"""2D k-space acquisition, filtering, Rician noise, FOV wraparound, and FFT reconstruction."""

import numpy as np

try:
    from .artifacts import add_motion_artifact
except ImportError:
    from artifacts import add_motion_artifact


def image_to_kspace(image: np.ndarray) -> np.ndarray:
    """Transform a 2D image into centered complex k-space."""
    return np.fft.fftshift(np.fft.fft2(image))


def kspace_to_image(kspace: np.ndarray) -> np.ndarray:
    """Reconstruct magnitude image from centered complex k-space."""
    return np.abs(np.fft.ifft2(np.fft.ifftshift(kspace))).astype(np.float32)


def kspace_log_magnitude(kspace: np.ndarray) -> np.ndarray:
    """Log-magnitude display of k-space so outer frequencies stay visible."""
    return np.log1p(np.abs(kspace)).astype(np.float32)


def apply_fov_wraparound(image: np.ndarray, fov_pct: int = 100) -> np.ndarray:
    """Simulate phase-encode wraparound aliasing along ky when FOV is smaller than the object."""
    if fov_pct >= 100:
        return image
    n = image.shape[0]
    fov = max(32, int(round(n * fov_pct / 100.0)))
    start = (n - fov) // 2
    end = start + fov

    wrapped = image[start:end, :].copy()
    top_h = min(start, fov)
    bot_h = min(n - end, fov)
    if top_h > 0:
        wrapped[-top_h:, :] += image[start - top_h : start, :]
    if bot_h > 0:
        wrapped[:bot_h, :] += image[end : end + bot_h, :]

    patch = wrapped[:, start:end]
    idx = np.linspace(0, fov - 1, n).astype(int)
    return patch[np.ix_(idx, idx)]


def crop_fov_labels(labels: np.ndarray, fov_pct: int = 100) -> np.ndarray:
    """Crop and resize tissue labels to match the active FOV."""
    if fov_pct >= 100:
        return labels
    n = labels.shape[0]
    fov = max(32, int(round(n * fov_pct / 100.0)))
    start = (n - fov) // 2
    end = start + fov
    patch = labels[start:end, start:end]
    idx = np.linspace(0, fov - 1, n).astype(int)
    return patch[np.ix_(idx, idx)]


def simulate_kspace(
    image: np.ndarray,
    matrix_size: int = 256,
    filter_type: str = "none",
    mask_mode: str = "full",
    noise_level: float = 0.0,
    nex: int = 1,
    fov_pct: int = 100,
    motion: float = 0.0,
    fse_blur: float = 0.0,
    seed: int | None = None,
) -> tuple[np.ndarray, np.ndarray]:
    """Run FOV wraparound -> 2D FFT -> crop/filter/mask -> FSE blur/motion/noise -> IFFT."""
    img = apply_fov_wraparound(image, fov_pct)
    n = img.shape[0]
    m = max(16, min(n, int(matrix_size)))
    k = image_to_kspace(img)

    start = (n - m) // 2
    end = start + m

    if m < n:
        cropped = np.zeros_like(k)
        cropped[start:end, start:end] = k[start:end, start:end]
        k = cropped

    if filter_type == "hamming":
        win_1d = np.hamming(m)
        k[start:end, start:end] *= np.outer(win_1d, win_1d)

    if mask_mode in ("center", "outer"):
        y, x = np.ogrid[:n, :n]
        r = np.hypot(x - n / 2.0, y - n / 2.0)
        if mask_mode == "center":
            k = np.where(r <= 0.15 * n, k, 0.0)
        else:
            k = np.where(r >= 0.08 * n, k, 0.0)

    if fse_blur > 0.0:
        ky = np.abs(np.linspace(-1.0, 1.0, n))
        k = k * np.exp(-fse_blur * ky)[:, None]

    if motion > 0.0:
        k = add_motion_artifact(k, amplitude=motion)

    if noise_level > 0.0:
        rng = np.random.default_rng(seed)
        sigma_img = (noise_level / 100.0) * 0.4 / np.sqrt(max(1, nex))
        sigma_k = sigma_img * n
        k = k + (rng.normal(0.0, sigma_k, k.shape) + 1j * rng.normal(0.0, sigma_k, k.shape))

    return kspace_to_image(k), kspace_log_magnitude(k)


if __name__ == "__main__":
    try:
        from .phantom import create_brain_phantom
        from .signal import simulate_signal
    except ImportError:
        from phantom import create_brain_phantom
        from signal import simulate_signal

    phantom = create_brain_phantom()
    img = simulate_signal(phantom, "SE", "3T", 500.0, 15.0)
    rec_full, _ = simulate_kspace(img, matrix_size=256)
    err = float(np.max(np.abs(img - rec_full)))
    print(f"Round-trip max error: {err:.2e}")
    assert err < 1e-4

    bg = phantom == 0
    r1, _ = simulate_kspace(img, noise_level=10.0, nex=1, seed=42)
    r4, _ = simulate_kspace(img, noise_level=10.0, nex=4, seed=42)
    print(f"NEX=1 bg mean={r1[bg].mean():.4f} std={r1[bg].std():.4f}")
    print(f"NEX=4 bg mean={r4[bg].mean():.4f} std={r4[bg].std():.4f}")
    assert r1[bg].mean() > 0.0 and r4[bg].std() < r1[bg].std()

    rfov, _ = simulate_kspace(img, fov_pct=70)
    assert rfov.shape == (256, 256)
    print(f"FOV=70% shape={rfov.shape}, mean={rfov.mean():.4f}")

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Fable-5 API',
    version: '1.0.0',
    description: 'Simple Express + Supabase API',
  },
  servers: [{ url: '/' }],
  paths: {
    '/': {
      get: {
        summary: 'API status',
        responses: { 200: { description: 'API is running' } },
      },
    },
    '/api/health': {
      get: {
        summary: 'Health check',
        tags: ['Health'],
        responses: { 200: { description: 'Server and Supabase config status' } },
      },
    },
    '/api/health/supabase': {
      get: {
        summary: 'Check Supabase connection',
        tags: ['Health'],
        responses: {
          200: { description: 'Supabase connection is ready' },
          503: { description: 'Supabase is not configured' },
        },
      },
    },
    '/api/courses': {
      get: {
        summary: 'Get courses',
        tags: ['Courses'],
        responses: { 200: { description: 'List of courses' } },
      },
    },
    '/api/auth/register': {
      post: {
        summary: 'Register user',
        tags: ['Auth'],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'John Doe' },
                  email: { type: 'string', example: 'john@example.com' },
                  password: { type: 'string', example: '123456' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Account created with Supabase Auth' },
          400: { description: 'Validation error or Supabase Auth error' },
          409: { description: 'Account already exists' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Login user',
        tags: ['Auth'],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', example: 'john@example.com' },
                  password: { type: 'string', example: '123456' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login successful with access token' },
          400: { description: 'Validation error' },
          401: { description: 'Invalid login credentials' },
        },
      },
    },
  },
};

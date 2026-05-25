// swagger.ts
import swaggerJSDoc from 'swagger-jsdoc';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Digital Banking Backend API',
    version: '1.0.0',
    description: 'API documentation for the NibssByPhoenix digital banking backend',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Local server' }],
};

const options = {
  swaggerDefinition,
  // Paths to files containing OpenAPI annotations
  apis: ['./src/routes/*.ts'],
};

export default swaggerJSDoc(options);

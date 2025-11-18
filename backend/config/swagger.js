const swaggerJsDoc = require('swagger-jsdoc');

const swaggerOptions = {
  swaggerDefinition: {
    openapi: '3.0.0',
    info: {
      title: 'Pharmacy Management API',
      version: '1.0.0',
      description: 'API for managing a pharmacy',
    },
    servers: [
      {
        url: 'http://localhost:5000/api/v1',
      },
    ],
    components: {
      schemas: {
        Product: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Product name',
              example: 'Aspirin 500mg'
            },
            genericName: {
              type: 'string',
              description: 'Generic name of the product',
              example: 'Acetylsalicylic Acid'
            },
            category: {
              type: 'string',
              description: 'Product category',
              example: 'Painkiller'
            },
            manufacturer: {
              type: 'string',
              description: 'Manufacturer of the product',
              example: 'Bayer'
            },
            price: {
              type: 'number',
              description: 'Price of the product',
              example: 12.50
            },
            stock: {
              type: 'integer',
              description: 'Current stock level',
              example: 100
            },
            minStock: {
              type: 'integer',
              description: 'Minimum stock level before reorder alert',
              example: 20
            },
            expiryDate: {
              type: 'string',
              format: 'date',
              description: 'Expiry date of the product',
              example: '2025-12-31'
            },
            batchNumber: {
              type: 'string',
              description: 'Batch number of the product',
              example: 'B12345XYZ'
            },
            description: {
              type: 'string',
              description: 'A brief description of the product',
              example: 'Used to reduce pain, fever, or inflammation.'
            }
          }
        }
      },
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        }
      }
    },
    security: [{
      bearerAuth: []
    }]
  },
  apis: ['./routes/*.js'],
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);

module.exports = swaggerDocs;


# AI Question Generator

An AI-powered application that analyzes compliance documents and generates relevant questions. This tool helps organizations ensure their documentation meets various compliance standards by automatically generating questions that need to be addressed.

## Features

- Document Analysis: Upload and analyze compliance documents (PDF, DOC, DOCX, XLS, XLSX)
- AI-Powered Question Generation: Automatically generates relevant questions based on document content
- Multiple Export Formats: Export generated questions in Excel, Word, or PDF formats
- Azure Storage Integration: Secure storage for compliance standards and documents
- OpenAI Integration: Advanced AI processing for intelligent question generation

## Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or later recommended)
- [npm](https://www.npmjs.com/) (comes with Node.js)
- [Git](https://git-scm.com/) for version control
- Azure Storage Account (for document storage)
- OpenAI API Key (for AI processing)

## Project Structure

```
ai-question-generator/
├── back-end/           # NestJS backend application
│   ├── src/           # Source code
│   │   ├── documents/ # Document processing module
│   │   ├── open-ai/   # OpenAI integration
│   │   └── azure-storage/ # Azure storage integration
│   └── test/          # Test files
└── front-end/         # Next.js frontend application
    ├── src/           # Source code
    ├── public/        # Static assets
    └── components/    # React components
```

## Environment Configuration

An example `.env.example` file is included with key environment variables required for both backend and frontend.

Create a `.env` file in the `back-end` directory with the following variables:

```env
# Server Configuration
PORT=4000
CORS_ORIGINS=http://localhost:3000,http://localhost:8080

# Azure Storage Configuration
AZURE_STORAGE_CONNECTION_STRING=your_azure_storage_connection_string
AZURE_STORAGE_CONTAINER_NAME=standards

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key

# Test Configuration
TEST_API_BASE_URL=http://localhost:4000
```

## Local Development Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd ai-question-generator
```

### 2. Install Dependencies
Install dependencies for both frontend and backend:
```bash
# Install all dependencies
npm run install:all

# Or install separately:
# Backend
cd back-end
npm install

# Frontend
cd front-end
npm install
```

### 3. Configure Environment
1. Copy the example environment file:
   ```bash
   cd back-end
   cp .env.example .env
   ```
2. Update the `.env` file with your configuration values

### 4. Start Development Servers

#### Option 1: Start Both Servers
```bash
npm run start:dev
```

#### Option 2: Start Separately
```bash
# Backend
npm run start:back

# Frontend
npm run start:front-end
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- API Documentation: http://localhost:4000/api

## Testing

### Load Testing
```bash
# Basic load test
cd back-end
npm run test:load

# Advanced load test
npm run test:load:advanced
```

### Unit Tests
```bash
cd back-end
npm run test
```

## Building for Production

1. Build both frontend and backend:
   ```bash
   npm run build
   ```

2. Start production servers:
   ```bash
   # Backend
   cd back-end
   npm run start:prod

   # Frontend
   cd front-end
   npm run start
   ```

## Deployment

### Backend Deployment
1. Build the backend:
   ```bash
   cd back-end
   npm run build
   ```
2. Deploy the `dist` folder to your hosting service
3. Ensure environment variables are configured on the server

### Frontend Deployment
1. Build the frontend:
   ```bash
   cd front-end
   npm run build
   ```
2. Deploy the `.next` folder to your hosting service
3. Configure environment variables for production

## Contributing

1. Create a new branch for your feature
2. Make your changes
3. Submit a pull request

## Troubleshooting

### Common Issues

1. **Port Already in Use**
   - Check if another process is using port 4000
   - Change the port in `.env` if needed

2. **Azure Storage Connection Issues**
   - Verify your connection string
   - Check if the container exists
   - Ensure proper permissions are set

3. **OpenAI API Issues**
   - Verify your API key
   - Check API rate limits
   - Ensure proper error handling
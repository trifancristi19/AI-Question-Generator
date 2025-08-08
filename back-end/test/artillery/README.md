# Artillery Load Testing

This directory contains load testing configurations for the AI Question Generator API.

## Available Test Configurations

We have several test configurations available:

1. **Basic Load Test** (`load-test.yml`) - Simple API endpoint testing
2. **Advanced Load Test** (`advanced-load-test.yml`) - More complex testing with metrics by endpoint
3. **Custom Functions Test** (`with-functions-test.yml`) - Testing with custom JavaScript functions

## Test Scenarios

The load tests include various scenarios:

1. **Get compliance standards** - Tests the `/documents/standards` endpoint
2. **Basic document operations** - Tests document-related operations
3. **API Endpoints Test** - Tests multiple API endpoints in sequence
4. **Custom Functions** - Tests using dynamic data generation

## Running Tests

Make sure your application is running before starting the tests:

```bash
# Start your NestJS application
npm run start:dev

# In a different terminal, run the load tests:
# (Make sure the API is running on http://localhost:4000)

# Run basic load test
npm run test:load

# Run advanced load test
npm run test:load:advanced  

# Run test with custom functions
npm run test:load:functions
```

## Generating HTML Reports

After running a test, you can generate HTML reports:

```bash
# For basic load test
npm run test:load:report

# For advanced test (manual command)
artillery report test/artillery/advanced-report.json

# For functions test (manual command)
artillery report test/artillery/functions-report.json
```

## Understanding the Results

The artillery report shows:

- Request rates
- Response times (min, max, median, p95, p99)
- HTTP codes returned
- Scenario counts and completion rates
- Custom metrics (if configured)

## Custom Functions

We've included custom JavaScript functions in `custom-functions.js` that:

1. Set up test environment before tests run
2. Generate random document types for testing
3. Clean up after test completion

## Troubleshooting

If you encounter errors:

1. Make sure your API is running on the correct port (default: 4000)
2. Check if the API endpoints in the test files match your actual API
3. Verify that any required authentication is correctly configured
4. For file upload tests, ensure the test files exist in the expected location

## Test Configuration

The test configuration in `load-test.yml` simulates traffic in three phases:

1. **Warm up phase**: 5 requests per second for 60 seconds
2. **Ramp up load**: Gradually increasing from 10 to 20 requests per second over 120 seconds
3. **Sustained load**: 20 requests per second for 60 seconds

You can modify these settings in the YAML file to adjust the load parameters.

## Adding New Scenarios

To add new test scenarios:
1. Add a new entry under the `scenarios` section in `load-test.yml`
2. Define the flow of HTTP requests
3. Add expectations for response status codes and content

Example:
```yaml
- name: "New scenario"
  flow:
    - get:
        url: "/your/endpoint"
        expect:
          - statusCode: 200
``` 
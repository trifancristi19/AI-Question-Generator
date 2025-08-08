'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Custom functions for Artillery load testing
 * This file provides helper functions that can be used in Artillery tests
 */
module.exports = {
  /**
   * Set up the test environment before scenarios run
   */
  setup: function(userContext, events, done) {
    // Check if we have test files available
    const testFilesDir = path.resolve(__dirname, '../../uploads/temp');
    
    if (!fs.existsSync(testFilesDir)) {
      fs.mkdirSync(testFilesDir, { recursive: true });
    }
    
    // Log test start
    console.log('Artillery test setup complete');
    return done();
  },
  
  /**
   * Generate random document type
   */
  randomDocumentType: function(userContext, events, done) {
    const documentTypes = ['policy', 'procedure', 'standard', 'guideline'];
    const randomType = documentTypes[Math.floor(Math.random() * documentTypes.length)];
    
    // Set the value in the virtual user's context
    userContext.vars.documentType = randomType;
    return done();
  },
  
  /**
   * Clean up after test completion
   */
  teardown: function(userContext, events, done) {
    console.log('Artillery test teardown complete');
    return done();
  }
}; 
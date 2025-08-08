// data.ts

// Static instructions for various document types
export const documentInstructions = {
    stakeholderAnalysis: `
    Focus on identifying the stakeholder-related areas in the document.
    Generate questions related to the following:
    - Stakeholder identification
    - Stakeholder interests and concerns
    - Communication strategies
    - Stakeholder engagement activities
  `,
    auditReport: `
    Focus on auditing procedures in the document.
    Generate questions related to:
    - Audit methodologies
    - Audit scope
    - Evidence collection
  `,
    riskAnalysis: `
    Focus on identifying and evaluating risks.
    Generate questions related to:
    - Risk assessment methodologies
    - Risk mitigation strategies
    - Risk response planning
  `,
    valueChainAnalysis: `
    Focus on identifying the value chain components in the document.
    Generate questions related to:
    - Key activities and processes in the value chain
    - Input and output relationships within the value chain
    - Value-adding activities and optimization strategies
    - Competitive advantage analysis through value chain processes
  `,
};

// Template for generating the final prompt dynamically
export const promptTemplate = `
  The following is the content from the document related to the selected compliance standards:

  Document Content:
  """{documentText}"""

  Using the content above, generate a set of relevant questions that would help evaluate compliance based on the selected standards. Ensure the questions address the critical compliance areas.

  For each identified compliance area in the document, generate relevant questions. Each question should have:
  - **The question itself**
  - **Required documentation/evidence** the organization should have to demonstrate compliance.

  Output the results in JSON format with the following structure:

  {
    "Category 1": [
      {
        "question": "Example question for Category 1",
        "required_documentation": "Relevant documentation for Category 1"
      }
    ],
    "Category 2": [
      {
        "question": "Example question for Category 2",
        "required_documentation": "Relevant documentation for Category 2"
      }
    ]
  }

  Ensure the questions are **dynamic** based on the document's actual content and relevance to the selected standards and document type.
  {dynamicInstructions}
`;


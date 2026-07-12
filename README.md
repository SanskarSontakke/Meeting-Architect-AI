# Meeting Architect AI

Meeting Architect AI is a powerful tool designed to streamline meeting preparation. By leveraging Google's Gemini 3.0 Pro, it automatically analyzes uploaded documents (such as meeting notes, project specs, or transcripts) to generate structured meeting agendas, suggest stakeholder roles, and facilitate agenda refinement through an integrated chatbot.

## Features

- **AI-Powered Agenda Generation**: Automatically extracts key stakeholders, time allocations, and discussion topics from uploaded documents.
- **Smart Role Suggestions**: Suggests roles for stakeholders based on the document content.
- **Topic Refinement**: Helps refine agenda item topics for better clarity.
- **Interactive Chatbot**: Allows users to chat with an AI assistant to further refine details and ask questions about the generated agenda.
- **Modern UI**: Sleek design with a dark mode interface, built with React and Tailwind CSS.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **AI Integration**: Google Generative AI SDK (Gemini 3.0 Pro)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

## Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- A Google Cloud Project with the Gemini API enabled and an API key.

## Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/SanskarSontakke/Meeting-Architect-AI.git
    cd Meeting-Architect-AI
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

## Configuration

1.  Create a `.env.local` file in the root directory.
2.  Add your Gemini API key to the file:

    ```env
    API_KEY=your_api_key_here
    ```

## Usage

1.  Start the development server:
    ```bash
    npm run dev
    ```

2.  Open your browser and navigate to `http://localhost:3000` (or the port shown in your terminal).

3.  **Upload a Document**: Use the sidebar to upload a text file, markdown file, or transcript.
4.  **Generate Agenda**: Click the "Generate Agenda" button to let the AI analyze the document.
5.  **Review and Refine**:
    *   Review the generated agenda items and stakeholders.
    *   Use the "Suggest Role" feature to automatically fill in stakeholder roles.
    *   Edit agenda items or use the chat assistant to make adjustments.

## License

[MIT](LICENSE)

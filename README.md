# 🌍 TripWise – Smart Travel Planner

### Your Budget. Your Journey. Your Adventure.

TripWise is an AI-powered smart travel planning application designed to simplify the process of discovering destinations, planning trips, managing travel budgets, and generating personalized itineraries.

Built using the MERN stack (MongoDB, Express.js, React.js, and Node.js), TripWise combines full-stack web development with a multi-agent AI architecture to deliver an intelligent and user-friendly travel planning experience.

The application helps travelers make informed decisions, optimize their travel expenses, and organize their journeys through AI-assisted recommendations and itinerary generation.

---

## 1. Project Overview

Planning a trip often involves researching destinations, comparing expenses, selecting accommodations, organizing activities, and creating daily itineraries.

These activities can be time-consuming when handled separately.

TripWise aims to simplify this process by providing a centralized platform where users can:

- Explore travel destinations.
- Discover destinations based on their preferences.
- Plan personalized trips.
- Estimate and manage travel expenses.
- Generate day-wise travel itineraries.
- Manage and organize planned trips.
- Get AI-powered travel assistance.

### Project Objectives

- Simplify travel planning through an integrated platform.
- Provide personalized destination recommendations.
- Help users plan trips within their budgets.
- Generate structured travel itineraries.
- Integrate AI agents to assist with travel-related tasks.
- Provide a responsive and user-friendly interface.

---

## 2. Features and Functionality

### Destination Explorer
- Explore different travel destinations.
- Search destinations.
- Discover places based on travel preferences.
- View destination information and highlights.

### Smart Trip Planner
- Enter starting location and destination.
- Select travel dates and number of travelers.
- Specify budget and travel preferences.
- Choose preferred transportation and accommodation options.
- Generate personalized travel plans.

### Budget Estimation
- Estimate transportation expenses.
- Calculate accommodation costs.
- Estimate food and local transportation expenses.
- Include activities and miscellaneous expenses.
- Help users understand their estimated trip budget.

### AI-Powered Itinerary Generation
- Generate personalized day-wise itineraries.
- Recommend activities and attractions.
- Organize travel schedules.
- Provide itinerary suggestions based on user preferences.

### User Authentication
- User registration and login.
- JWT-based authentication.
- Secure password handling.
- Protected application routes.

### My Trips
- Manage planned trips.
- View saved travel plans.
- Access trip information.
- Organize travel details.

### AI Travel Assistant
TripWise uses a multi-agent AI architecture to support different travel-related activities.

---

## 3. Multi-Agent AI Architecture

TripWise incorporates six specialized AI agents coordinated through a central AI orchestrator.

| Agent | Responsibility |
|---|---|
| Travel Assistant Agent | Understands user requests and provides travel assistance. |
| Destination Recommendation Agent | Recommends destinations based on user preferences and budget. |
| Budget Optimization Agent | Helps estimate expenses and identify cost-saving opportunities. |
| Itinerary Planning Agent | Generates personalized day-wise travel itineraries. |
| Travel Research Agent | Provides destination information, highlights, and travel guidance. |
| Travel Support Agent | Assists with travel preparation, packing lists, and common travel questions. |

### AI Orchestration

The AI Orchestrator coordinates requests and routes them to the appropriate specialized agent.

The architecture is designed to separate responsibilities, improve maintainability, and support the integration of different AI providers.

Supported AI provider configurations:

- Google Gemini
- OpenAI
- Groq

Actual provider availability depends on API key configuration.

---

## 4. Technologies Used

### Frontend
- React.js
- TypeScript
- HTML5
- CSS3
- JavaScript
- Vite

### Backend
- Node.js
- Express.js
- TypeScript
- REST APIs

### Database
- MongoDB
- MongoDB Atlas
- Mongoose ODM

### Authentication and Security
- JSON Web Tokens (JWT)
- Password hashing
- Request validation
- NoSQL injection protection

### AI Integration
- Google Gemini API
- OpenAI API
- Groq API
- Multi-Agent AI Architecture

### Development Tools
- Visual Studio Code
- Git
- GitHub
- npm
- MongoDB Compass
- Code0 VS Code Extension

---

## 5. Application Architecture

TripWise follows a modular full-stack architecture.

```text
                 USER
                   |
                   v
          REACT.JS FRONTEND
                   |
                   v
             REST APIs
                   |
                   v
        NODE.JS + EXPRESS.JS
                   |
          -------------------
          |        |        |
          v        v        v
       AUTH    TRIP API   AI API
          |        |        |
          -------------------
                   |
                   v
            AI ORCHESTRATOR
                   |
       ---------------------------
       |       |       |         |
       v       v       v         v
   Travel  Destination Budget  Itinerary
 Assistant Recommendation Agent   Agent
       |
       v
   Research Agent
       |
       v
   Travel Support Agent
                   |
                   v
              MONGODB
                   |
                   v
          STORED APPLICATION DATA
```

### Architecture Benefits

- Separation of frontend and backend responsibilities.
- Modular API organization.
- Centralized database integration.
- Specialized AI agent responsibilities.
- Easier maintenance and future enhancements.

---

## 6. Project Folder Structure

The project follows a modular structure.

```text
TRIPWISE/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── data/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── ai/
│       ├── agents/
│       ├── providers/
│       └── orchestrator/
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── pages/
│   ├── types/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── tests/
│
├── server.ts
├── server.js
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── .gitignore
```

*Note: This is the logical project structure. Update individual directory names if they differ from your actual repository.*

---

## 7. Installation and Setup

Follow these instructions to run TripWise locally.

### Prerequisites

Install the following:

- Node.js (v18 or later recommended)
- npm
- MongoDB Atlas account or a local MongoDB installation
- Git
- Visual Studio Code

### Step 1: Clone the Repository

```bash
git clone https://github.com/jayashankarvatti/TRIPWISE.git
```

### Step 2: Navigate to the Project

```bash
cd TRIPWISE
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env` file in the root directory.

Add the following configuration:

```env
# MongoDB Configuration
MONGODB_URI=your_mongodb_connection_string

# AI Provider Configuration
AI_PROVIDER=gemini

GEMINI_API_KEY=your_gemini_api_key
OPENAI_API_KEY=
GROQ_API_KEY=

# Weather API (Optional)
OPENWEATHER_API_KEY=

# Server Configuration
PORT=3000

# JWT Authentication
JWT_SECRET=your_long_random_secret
```

Replace the placeholder values with your own credentials.

**Security Notice:**
- Never upload `.env` to GitHub.
- Never expose database credentials or API keys.
- Use strong secrets for authentication.
- Configure environment variables separately in production.

### Step 5: Start the Application

Run the development server:

```bash
npm run dev
```

The application should be available at:

```text
http://localhost:3000
```

### Step 6: Verify Backend Connectivity

Open:

```text
http://localhost:3000/api/health
```

The health endpoint provides information about the backend service, database connection, and AI provider configuration.

---

## 8. API Overview

The backend exposes REST API endpoints for application functionality.

| API Route | Purpose |
|---|---|
| `/api/health` | Backend and service health information |
| `/api/auth` | Authentication operations |
| `/api` | Trip management operations |
| `/api/ai` | AI-related operations |

The API implementation is organized into separate route modules to improve maintainability.

Refer to the backend route files for the implemented HTTP methods and request parameters.

---

## 9. Testing and Debugging

Testing is an important part of the development process.

The application should be validated across the following areas.

### Frontend Testing
- Verify application loading.
- Test navigation between pages.
- Validate form inputs.
- Check responsive layouts.
- Verify user interactions.

### Backend Testing
- Verify REST API responses.
- Test request validation.
- Check error handling.
- Verify authentication operations.
- Test trip management operations.

### Database Testing
- Verify MongoDB Atlas connectivity.
- Validate database operations.
- Check document creation and retrieval.
- Verify persistent data storage.

### AI Testing
- Verify AI provider configuration.
- Test agent request routing.
- Validate AI-generated responses.
- Check fallback behavior when an AI provider is unavailable.

### Known Limitations

- Live AI functionality requires valid API credentials.
- Live weather information requires an appropriate weather API configuration.
- AI-generated travel recommendations should be independently verified.
- Actual travel prices and availability may vary.
- Deployment-specific environment variables must be configured separately.

---

## 10. AI Development Experience – Code0

Code0 VS Code Extension was selected as an AI-assisted development tool during the development process.

The following activities document how AI-assisted development can support the implementation process.

### Development Activity 1: Application Understanding

**Task:** Understanding the existing project structure and application architecture.

**Code0 Assistance:** Used Code0 to assist with understanding the project organization, identifying important files, and navigating the application structure.

**Independent Verification:** Reviewed the project files and checked the relationships between frontend, backend, and database components.

**Outcome:** Improved understanding of the existing application architecture.

### Development Activity 2: Frontend Development

**Task:** Developing and improving React components.

**Code0 Assistance:** Used Code0 to assist with component development, code suggestions, and frontend improvements.

**Independent Verification:** Reviewed component logic, checked application rendering, and tested user interactions.

**Outcome:** Improved frontend development workflow and component organization.

### Development Activity 3: Backend API Development

**Task:** Implementing backend API functionality.

**Code0 Assistance:** Used Code0 for assistance with Express.js route organization, API implementation, and debugging suggestions.

**Independent Verification:** Reviewed API logic and tested endpoint responses.

**Outcome:** Improved backend development and API organization.

### Development Activity 4: MongoDB Integration

**Task:** Connecting the application to MongoDB Atlas.

**Code0 Assistance:** Used Code0 to assist with database configuration and connection-related debugging.

**Independent Verification:** Checked MongoDB connectivity, reviewed Mongoose configuration, and verified database operations.

**Outcome:** Improved understanding of database integration and connection troubleshooting.

### Development Activity 5: Debugging and Testing

**Task:** Identifying and resolving application errors.

**Code0 Assistance:** Used Code0 to assist with debugging, code analysis, and troubleshooting suggestions.

**Independent Verification:** Reproduced errors, examined terminal output, and tested the application after changes.

**Outcome:** Improved debugging workflow and application reliability.

*Important: Retain only activities you actually performed using Code0. Replace these descriptions with your real prompts, suggestions, changes, and verification results. Do not claim Code0 assistance for work completed using other tools.*

---

## 11. Screenshots and Demonstration

Application screenshots will be added here to demonstrate the implemented functionality.

Suggested screenshots:

1. Home Page
2. Destination Explorer
3. Smart Trip Planner
4. Budget Estimation
5. AI Travel Assistant
6. Generated Itinerary
7. My Trips Dashboard
8. User Authentication

### Live Demo

**Application URL:** To be added.

**GitHub Repository:**  
https://github.com/jayashankarvatti/TRIPWISE

---

## 12. Future Enhancements

Potential future improvements include:

- Real-time flight and hotel integrations.
- Live weather information.
- Interactive travel maps.
- Advanced budget optimization.
- Collaborative trip planning.
- More detailed travel analytics.
- Improved AI agent coordination.
- Cloud deployment and monitoring.

---

## 13. Developer

**Project:** TripWise – Smart Travel Planner

**Developer:** Jayashankar Vatti

**GitHub:**  
https://github.com/jayashankarvatti

**Project Repository:**  
https://github.com/jayashankarvatti/TRIPWISE

---

## 14. Acknowledgement

Developed as part of the Software Developer Intern practical assessment for **Frigga Cloud Labs**.

The project demonstrates full-stack application development, database integration, API development, AI-assisted development practices, testing, debugging, and software documentation.

---

### License

This project is developed for educational and assessment purposes.
# Requisition Management System

A full-stack application for managing requisitions, events, and support requests. Built with React + Vite on the frontend and Node.js/Express on the backend.

## Project Structure

```
requisition-app/       # React frontend application
server/               # Node.js backend server
package.json          # Root package configuration
```

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone and navigate to the project:**
   ```bash
   cd Requisition
   ```

2. **Install dependencies for both frontend and backend:**
   ```bash
   npm install
   ```

   This will install dependencies for both the `requisition-app` and `server` directories.

3. **Set up environment variables:**
   
   Create a `.env` file in the `server` directory (if needed) with your configuration.

### Running the Application

#### Option 1: Run Both Frontend and Backend
```bash
npm start
```

#### Option 2: Run Separately

**Backend Server:**
```bash
cd server
npm start
```

**Frontend (in another terminal):**
```bash
cd requisition-app
npm run dev
```

## Architecture

### Frontend (`requisition-app/`)

**Tech Stack:**
- React with Vite
- Tailwind CSS for styling
- Context API for state management
- Axios for API requests

**Key Features:**
- User authentication (Login page)
- Protected routes for authorized users
- Admin dashboard and management pages
- Event creation and management
- Support ticket system
- Responsive UI with Sidebar and TopBar navigation

**Main Pages:**
- `Login.jsx` - User authentication
- `Dashboard.jsx` - User dashboard
- `AdminDashboard.jsx` - Admin overview
- `AdminRequests.jsx` - Manage requisitions
- `AdminSupport.jsx` - Support ticket management
- `ERCForm.jsx` - Equipment Request Confirmation form
- `NewEvent.jsx` - Create new events
- `Support.jsx` - User support interface

### Backend (`server/`)

**Tech Stack:**
- Node.js with Express
- SQL database with custom schema
- Authentication and authorization

**Main Files:**
- `index.js` - Express server setup
- `db.js` - Database configuration
- `schema.sql` - Database schema
- `scripts/` - Utility scripts for testing and migration

**Key Scripts:**
- `smoke-test.js` - API endpoint testing
- `backend-role-test.js` - Role and permission testing
- `migrate-notifications.js` - Database migration utility

## API Testing

Run the smoke test to verify all API endpoints:

```bash
cd server
npm run smoke-test
```

Optional environment variable override:
```bash
API_BASE_URL=http://localhost:5000/api npm run smoke-test
```

## Features

- ✅ User authentication and role-based access control
- ✅ Equipment requisition management
- ✅ Event scheduling and management
- ✅ Support ticket system
- ✅ Admin dashboard with analytics
- ✅ Responsive design with Tailwind CSS
- ✅ Protected routes for authorized users

## Development

### Frontend Development

```bash
cd requisition-app
npm run dev      # Start dev server with HMR
npm run build    # Build for production
npm run lint     # Run ESLint
npm run preview  # Preview production build
```

### Backend Development

```bash
cd server
npm start        # Start the server
npm run smoke-test  # Run API tests
```

## Database

The project uses SQL for data persistence. Database schema is defined in `server/schema.sql`.

To initialize the database, run the schema file against your SQL server:
```bash
# Example with sqlite
sqlite3 database.db < server/schema.sql
```

## Authentication

The application uses session-based authentication with:
- Login form for user credentials
- Protected routes requiring authentication
- Role-based access control for admin features
- Auth context for app-wide state management

## Support

For issues or questions:
1. Check the smoke test to verify API connectivity
2. Review the database schema for data structure
3. Check browser console for frontend errors
4. Review server logs for backend issues

## License

[Add your license information here]

## Contributors

[Add contributor information here]

# StockWise – Inventory & Sales Management System

A full-stack inventory and sales management application built with the MERN stack. StockWise helps businesses manage products, monitor inventory levels, process sales, generate invoices, track stock movements, and analyze business performance through an interactive dashboard.

## Live Application

- **Frontend:** https://stockwise-inventory-management-seven.vercel.app/
- **Backend API:** https://stockwise-inventory-api.onrender.com
- **GitHub Repository:** https://github.com/Natia-12/stockwise-inventory-management

## Overview

StockWise is designed to simplify inventory and sales operations for businesses.

The application provides a centralized platform where authorized users can manage products, monitor stock availability, record inventory movements, process customer sales, and view business analytics.

It includes secure authentication, automated inventory updates, persistent notifications, and a responsive dashboard.

## Key Features

### 1. Authentication & User Management
- Secure user registration and login.
- JWT-based authentication.
- Password hashing with bcrypt.
- Protected API routes.
- Role-based access control.
- User profile and password management.

### 2. Product Management
- Create, view, update, and delete products.
- Manage product information and pricing.
- Track available stock quantities.
- Configure low-stock thresholds.
- Monitor product inventory status.

### 3. Inventory Management
- Record stock-in transactions.
- Record stock-out transactions.
- Adjust inventory quantities.
- Automatically update product stock.
- Maintain detailed stock movement history.
- Identify products requiring restocking.

### 4. Sales Management
- Create sales transactions.
- Automatically deduct sold quantities from inventory.
- Calculate sales totals.
- Maintain sales history.
- Generate and view sales invoices.
- Record stock movements associated with sales.

### 5. Dashboard & Analytics
- View business performance summaries.
- Monitor inventory statistics.
- Track sales performance.
- Visualize business data using charts.
- Identify popular products and low-stock items.

### 6. Notification System
- Persistent application notifications.
- Low-stock alerts.
- Recent sales notifications.
- Notification center accessible from the dashboard.

### 7. Responsive User Interface
- Modern dashboard layout.
- Sidebar navigation.
- Interactive tables and forms.
- Reusable React components.
- Lucide icons.
- Responsive application interface.

## Technology Stack
## Application Screenshots

### Dashboard
The dashboard provides an overview of business performance, inventory status, and sales activity.

![StockWise Dashboard](screenshots/dashboard.png)

### Inventory Management
Manage products, monitor available quantities, and identify low-stock products.

![StockWise Inventory](screenshots/inventory.png)

### Sales Management
Process transactions, review sales history, and access invoices.

![StockWise Sales](screenshots/sales.png)

### Business Analytics overview
Visualize sales and inventory performance through interactive charts.

![StockWise Analytics](screenshots/analytics.png)

### Business Analytics overview
![StockWise Analytics](screenshots/analytics1.png)
### Frontend
- React 19
- Vite
- JavaScript
- Axios
- React Router
- Recharts
- Lucide React
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Tokens (JWT)
- bcrypt / bcryptjs
- dotenv
- CORS

### Database
- MongoDB Atlas

### Deployment
- Vercel – Frontend hosting
- Render – Backend hosting
- MongoDB Atlas – Cloud database

## Project Structure

```text
stockwise-inventory-management/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env.example
│   └── package.json
│
└── README.md
```

## Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB database or MongoDB Atlas account
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Natia-12/stockwise-inventory-management.git

cd stockwise-inventory-management
```

### 2. Configure the Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_secret
```

Replace the placeholder values with your own configuration. Never commit your actual `.env` file or credentials.

Start the backend:

```bash
npm start
```

### 3. Configure the Frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Application Workflow

1. A user logs into the application using their credentials.
2. The dashboard displays inventory and business information.
3. Users manage products and their stock levels.
4. Stock-in, stock-out, and adjustment operations update inventory.
5. Users process sales through the sales module.
6. The system automatically deducts sold quantities from inventory.
7. Stock movements are recorded for tracking.
8. Sales information and invoices remain available in sales history.
9. Dashboard analytics and notifications help users monitor business operations.

## Security

StockWise implements several security practices:

- JWT-based authentication.
- Password hashing.
- Protected backend routes.
- Role-based authorization.
- Environment variables for sensitive configuration.
- Separation of frontend and backend applications.

## Deployment

The application is deployed using:

| Component | Platform |
|---|---|
| React Frontend | Vercel |
| Express Backend | Render |
| MongoDB Database | MongoDB Atlas |

The production frontend communicates with the deployed backend through the configured API URL.

## Future Improvements

Potential enhancements include:

- Advanced reporting and downloadable reports.
- Customer and supplier management.
- Barcode scanning.
- Multiple warehouse support.
- Sales export functionality.
- More advanced user permission management.

## Author

**Natinael Assefa Workeye**

Computer Science and Management Graduate | Full-Stack Developer

- GitHub: https://github.com/Natia-12
- Portfolio: https://natinael-developer-portfolio.vercel.app/

---

*StockWise – Making inventory and sales management simpler, smarter, and more efficient.*
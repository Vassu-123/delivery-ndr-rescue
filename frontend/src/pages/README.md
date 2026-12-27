# Dellivery NDR Rescue

A delivery exception management and NDR (Non-Delivery Report) analytics platform built to help operations teams understand failed delivery attempts and manage shipment recovery.

## Project Overview

Dellivery NDR Rescue provides a dashboard to monitor shipment performance, analyze non-delivery reasons, view recovery recommendations, and track recovery status.

## Features

- **Dashboard:** Shipment statistics and NDR dataset overview.
- **Data Upload:** Upload shipment data using CSV files.
- **NDR Analytics:** Analyze delivery failure reasons and brand-wise statistics.
- **AI Analysis:** Display shipment risk and analysis insights.
- **Recommendations:** Provide suggested recovery actions.
- **Rescue Tracking:** Track recovery statuses such as Pending, Contacted, Rescheduled, and Resolved.
- **Analytics:** View delivery and recovery performance.

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite
- CSS

**Backend**
- Node.js
- Express.js
- TypeScript

**Database**
- MySQL

## Project Structure

```text
dellivery-ndr-rescue/
├── backend/
├── docs/
├── frontend/
└── src_backup/
```

## Setup

### 1. Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder with your local MySQL configuration.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 3. Run Backend

Open a separate terminal:

```bash
cd backend
npm run dev
```

Configure the database before starting the backend.

## Database

Create a MySQL database named:

```sql
CREATE DATABASE dellivery_ndr;
```

Configure the database credentials in `backend/.env`.

## Important Note

This project is an MVP/prototype for NDR analytics and shipment recovery management. Recovery recommendations are decision-support suggestions; actual courier/TMS integrations and customer communication require separate configuration.

## Developer

Developed as a full-stack project using React, TypeScript, Node.js, Express.js, and MySQL.

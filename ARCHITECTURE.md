# Dellivery NDR Rescue – Architecture

## 1. Project Overview

Dellivery NDR Rescue is a full-stack MVP designed to help operations teams understand Non-Delivery Reports (NDRs), analyze failed deliveries, and track shipment recovery.

## 2. Architecture

```text
                Operations User
                      |
                      v
          React + TypeScript Frontend
                (Vite)
                      |
                REST API Calls
                      |
                      v
          Node.js + Express Backend
                (TypeScript)
                      |
                      v
                 MySQL
                      |
          +-----------+-----------+
          |           |           |
       Shipments   NDR Events  Recovery
          |           |           |
          +-----------+-----------+
                      |
                      v
             Dashboard Analytics
```

## 3. Technology Stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, Express.js, TypeScript
- Database: MySQL
- API communication: REST APIs
- Development tools: VS Code, MySQL Workbench, Git and GitHub

## 4. Current Implemented Features

- Shipment CSV upload.
- Shipment data storage in MySQL.
- NDR event listing with pagination.
- NDR reason and brand analytics.
- Delivery failure breakdown.
- Recovery recommendations.
- Recovery status tracking.
- Dashboard analytics and summary metrics.

## 5. Data Flow

1. Operations users upload shipment data through the frontend.
2. The frontend sends shipment data to the backend API.
3. The backend validates and stores the records in MySQL.
4. NDR APIs provide paginated event data and summary statistics.
5. The dashboard displays analytics and recovery information.
6. Recovery status changes are saved through backend APIs.

## 6. Design Decisions and Trade-offs

- React and TypeScript provide a structured frontend.
- Express provides lightweight REST API endpoints.
- MySQL stores shipment and recovery records.
- Pagination helps retrieve large NDR datasets efficiently.
- The current implementation focuses on a functional MVP rather than a complete production integration.

## 7. Current Limitations and Future Improvements

The current MVP does not yet include a live external TMS integration, WhatsApp messaging, an autonomous multilingual conversation agent, or automated TMS write-back.

Future improvements:
- External TMS polling and webhook integration.
- Retry, backoff, rate limiting and idempotent write operations.
- Multilingual customer conversation workflow.
- Customer opt-out and PII masking.
- Shipment event timeline and human takeover.
- Evaluation harness for sample conversations.
- Production deployment and monitoring.
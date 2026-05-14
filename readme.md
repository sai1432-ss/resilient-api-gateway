# Resilient ML API Gateway

> A robust microservices architecture demonstrating high-availability patterns, including **Distributed Rate Limiting**, **Circuit Breaking**, and **Asynchronous Event Logging**. The system is designed to handle a "flaky" downstream Machine Learning service by protecting resources and maintaining system stability.

---

## 1. Project Description

This project implements a **Resilient API Gateway** that sits between users and a Machine Learning inference service. It uses **Redis** as a high-performance state store to manage traffic limits and track service health.

The primary goal is to demonstrate how a gateway can **prevent cascading failures** in a distributed system.

---

## 2. High-Level Architecture

```
┌─────────────┐       ┌─────────────────────┐       ┌──────────────┐
│   Client    │──────▶│   API Gateway       │──────▶│  ML Service  │
│             │       │   (Port 5000)       │       │  (Port 5001) │
└─────────────┘       │                     │       └──────────────┘
                      │ • Rate Limiting      │
                      │ • Circuit Breaking   │       ┌──────────────┐
                      │ • Event Logging      │──────▶│    Redis     │
                      └─────────────────────┘       │  (Port 6379) │
                                                     └──────┬───────┘
                                                            │
                                                     ┌──────▼───────┐
                                                     │    Event     │
                                                     │   Consumer   │
                                                     └──────────────┘
```

| Service | Port | Role |
|---|---|---|
| **API Gateway** | `5000` | Entry point — handles routing, rate limiting, and circuit breaking |
| **ML Service** | `5001` | Simulated inference service with a programmed **20% failure rate** and variable latency |
| **Redis** | `6379` | Rate limit counter and message broker for event streaming |
| **Event Consumer** | — | Background worker that processes system events from a Redis Stream |

---

## 3. Setup Instructions

### Prerequisites

- Docker and Docker Compose installed
- Postman or `curl` for testing

### Steps

**1. Clone the Repository:**

```bash
git clone https://github.com/sai1432-ss/resilient-api-gateway
cd resilient-api-gateway
```

**2. Configure Environment:**

The system is pre-configured for Docker. Ensure ports `5000`, `5001`, and `6379` are not in use.

**3. Launch the System:**

```bash
docker-compose down -v   # Clears old volumes/state
docker-compose up --build
```

---

## 4. How to Run Tests

Since the ML service is **"flaky" by design** (80% success / 20% failure), you can test resilience by sending multiple requests to:

```
POST http://localhost:5000/api/v1/inference
```

| Method | Description |
|---|---|
| **Manual Testing** | Use the provided Postman collection or `curl` |
| **Automated Observation** | Watch the terminal logs for the `event_consumer` container to see real-time state transitions and rate-limit triggers |

---

## 5. API Endpoints

### `POST /api/v1/inference`

**Request Body:**

```json
{
  "data": [1.2, 3.4, 0.5, 2.1]
}
```

**Successful Response — `200 OK`:**

```json
{
  "prediction": [0.85, 0.15],
  "status": "success",
  "latency": "142ms"
}
```

**Rate Limited — `429 Too Many Requests`:**

```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Try again later."
}
```

**Circuit Open — `503 Service Unavailable`:**

```json
{
  "error": "Service Unavailable",
  "message": "Circuit is OPEN. ML service is temporarily unavailable."
}
```

---

## 6. Triggering Resilience States

### ⚡ Rate Limiting

| Property | Value |
|---|---|
| **Threshold** | 5 requests per 10 seconds |
| **How to Trigger** | Click "Send" in Postman **6 times rapidly** |
| **Effect** | The 6th request returns `429 Too Many Requests` |

### 🔌 Circuit Breaker

| Property | Value |
|---|---|
| **Threshold** | 3 consecutive failures |
| **How to Trigger** | Keep sending requests until the 20% flakiness hits 3 times in a row |
| **Effect** | Logs show `CLOSED → OPEN`. Subsequent requests return `503` immediately for **15 seconds**, without hitting the ML service |

**Circuit Breaker State Flow:**

```
           3 failures
 CLOSED ───────────────▶ OPEN
    ▲                      │
    │      Success         │  15s timeout
    │                      ▼
    └────────────────  HALF-OPEN
          1 test req
```

---

## 7. Algorithms and Implementation

### Rate Limiting — Fixed Window Counter

Uses Redis `INCR` and `EXPIRE` commands for **atomic counting** across multiple gateway instances.

```
Request arrives
      │
      ▼
INCR rate_limit:{ip}   ──▶  Count = 1?  ──▶  EXPIRE key (10s)
      │
      ▼
  Count > 5?
   YES ──▶ 429 Too Many Requests
   NO  ──▶ Forward to ML Service
```

**Why this approach:**
- Simple and memory-efficient
- Atomic across multiple gateway instances
- Prevents brute-force flooding of the ML service

### Circuit Breaker — State Machine

A custom state machine with three states:

| State | Behaviour |
|---|---|
| `CLOSED` | Normal operation. Failures are tracked. |
| `OPEN` | Failure threshold exceeded. Requests are **immediately rejected** to allow the ML service to recover. |
| `HALF-OPEN` | After a 15s timeout, **one test request** is allowed to check if the service is back online. |

---

## 8. Technologies Used

| Technology | Purpose |
|---|---|
| **Node.js & Express** | Core application framework |
| **Redis** | Distributed counting, locking, and Event Streaming (`XADD`) |
| **Axios** | Promise-based HTTP client for service-to-service communication |
| **Docker & Docker Compose** | Containerization and orchestration |

---

## 9. Design Decisions

### Decoupled Logging via Redis Streams

Event logging is handled by a **separate `event-consumer` service** that reads from a Redis Stream. This means:

- The main API request path is never blocked by logging I/O
- High-volume event processing doesn't impact response latency
- Events are durable and can be replayed if the consumer crashes

### Docker Internal DNS Networking

Services communicate via Docker's internal DNS (e.g., `http://ml-service:5001`) instead of `localhost`. This avoids container networking pitfalls where `localhost` resolves to the container itself rather than the target service.


---

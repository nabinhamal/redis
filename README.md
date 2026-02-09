# Redisplay

This project demonstrates a robust Node.js application architecture leveraging **Express**, **Redis**, and **BullMQ** for scalable background job processing, session management, and caching.

## Features

- **Session Management**: Custom Redis-backed session middleware with secure, HTTP-only cookie handling.
- **Rate Limiting**: Protects your API from abuse using `express-rate-limit`.
- **Intelligent Caching**: Route-level caching with user-specific keys to optimize performance.
- **Background Jobs**: Asynchronous processing queue using `BullMQ` (Redis-based) for tasks like sending emails.
- **Worker Process**: Dedicated worker implementation to consume jobs independently of the main API server.
- **Environment Configuration**: Secure configuration via `.env`.

## Prerequisites

Before running this project, ensure you have the following installed:

- **Node.js**: (v18 or higher recommended)
- **pnpm**: Fast, disk space efficient package manager.
- **Redis Server**: A running Redis instance (default: `localhost:6379`).

## Installation

1.  **Clone the repository**:

    ```bash
    git clone <repository-url>
    cd redisplay
    ```

2.  **Install dependencies**:
    ```bash
    pnpm install
    ```

## Configuration

1.  **Environment Variables**:
    Create a `.env` file in the root directory based on the example below or your requirements.

    ```bash
    # Required for encrypting session/cache keys
    ENCRYPTION_KEY=your-secure-encryption-key-here

    # Optional (defaults to 3000)
    PORT=3000
    ```

2.  **Redis Connection**:
    The application connects to Redis on `localhost:6379` by default. To change this, modify `client.js`.

## Usage

### 0. Start Redis

Ensure your Redis server is running:

```bash
redis-server
```

### 1. Start the API Server

Launch the main Express application:

```bash
node server.js
```

The server will start on `http://localhost:3000`.

### 2. Start the Job Worker

Open a new terminal and start the worker process to process background jobs:

```bash
node worker.js
```

### 3. Add Jobs to Queue

Run the producer script to add a test job (simulating an email notification) to the queue:

```bash
node producer.js
```

You should see output in the worker terminal indicating the job was processed.

## API Endpoints

- `GET /`: **Home**. Checks authentication status. Returns user info if logged in, or guest info.
- `POST /login`: **Login**. Creates a session. Accepts JSON body `{ "userId": "...", "username": "..." }`.
- `POST /logout`: **Logout**. Destroys the current session.
- `GET /todos`: **Todos**. Fetches todo items from an external API (proxied).

## Project Structure

- `server.js`: Main entry point for the Express API server.
- `worker.js`: Consumer process that listens to the `email-queue`.
- `producer.js`: Script to add jobs to the queue.
- `client.js`: Redis client configuration (shared between app and BullMQ).
- `middleware/`: Contains `session.js` (session logic) and `cache.js` (caching logic).

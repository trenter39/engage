# Engage

Engage is an engineering analytics and task-tracking platform designed to monitor developer performance and communication engagement in real-time. Built with **Node.js**, **Express.js**, **React**, and **PostgreSQL**.

## Setup Instructions

1. Clone the repository:

```
git clone https://github.com/trenter39/engage.git
cd engage
```

2. Install packages via **npm** for both client and server:

```
# Install initial dependencies
npm install

# Install client and server dependencies
cd client && npm install && cd ../server && npm install
```

3. Create database in **PostgreSQL**:

```
create database engage;
```

4. Apply the database schema and migrations using **Drizzle ORM**:

```
npm run db:generate
npm run db:migrate
```

5. Configure environmental variables by creating a `.env` file in the `server` directory. The file must contain the following fields:

```
PORT=8080
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgres://postgres:password@localhost:5432/engage
JWT_SECRET=jwt_secret_key
JWT_EXPIRES_IN=7d
NODE_ENV=production
```

6. Start the development environment:

```
npm run dev
```

Now you can visit the platform via `http://localhost:5173`.

## Docker Setup (Recommended)

For a quick out-of-the-box experience without manual database setup, run with Docker Compose:

```
docker compose up
```

![engage preview](./previews/dashboard_page_1.png)

// A simple Express server to represent the web-based ticket booking application.
const express = require('express');
const app = express();
const PORT = 3000;

app.get('/', (req, res) => {
  res.status(200).send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Ticket Booking App</title>
        <style>
            body { font-family: 'Arial', sans-serif; background-color: #f0f4f8; text-align: center; padding-top: 50px; }
            .container { background-color: #ffffff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1); display: inline-block; }
            h1 { color: #004d99; }
            p { color: #333; }
            .version { margin-top: 20px; font-size: 0.8em; color: #777; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>Welcome to the Automated Ticket Booking System - FINAL PRODUCTION DEPLOYMENT!</h1>
            <p>This application is deployed via a fully automated CI/CD pipeline using Git, Docker, Jenkins, and Kubernetes.</p>
            <p class="version">Application Version: 1.0 (Running on port ${PORT})</p>
            <p>Deployment Status: SUCCESS</p>
        </div>
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

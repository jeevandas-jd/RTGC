// server.js
require('dotenv').config(); // Load environment variables

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const Message = require('./models/Message'); // Import the Mongoose Model
const cors = require('cors'); // Required to allow client connection

const app = express();
const server = http.createServer(app); // Create an HTTP server from the Express app
const PORT = process.env.PORT || 5000;

// --- Express Middleware and Config ---
app.use(cors({
    origin: '*', // Allow all origins for this learning project
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
}));
app.use(express.json());

// Basic health check endpoint
app.get('/', (req, res) => {
    res.send('Real-Time Chat Server is running.');
});

// --- MongoDB Connection ---
mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected successfully.'))
    .catch((err) => console.error('MongoDB connection error:', err));


// --- Socket.IO Setup ---
const io = new Server(server, {
    cors: {
        origin: '*', // Allow all origins for the socket connection
        methods: ['GET', 'POST'],
    },
});

// The core Socket.IO event handler
io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.id}`);

    // 1. Send Message History on Connection
    try {
        const history = await Message.find().sort({ timestamp: 1 }).limit(50);
        socket.emit('messageHistory', history);
    } catch (err) {
        console.error('Error fetching message history:', err);
    }

    // 2. Listen for a new message from a client
    socket.on('sendMessage', async (data) => {
        // data should contain { username: '...', text: '...' }
        const newMessage = new Message({
            username: data.username || 'Anonymous',
            text: data.text,
        });

        try {
            // Save to database
            const savedMessage = await newMessage.save();

            // 3. Broadcast the message to all connected clients
            // 'receiveMessage' is the event the clients will listen for
            io.emit('receiveMessage', savedMessage);
            console.log(`Message broadcasted: ${savedMessage.text}`);

        } catch (err) {
            console.error('Error saving or broadcasting message:', err);
        }
    });

    // 4. Handle client disconnection
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
    });
});


// --- Start Server ---
server.listen(PORT, () => {
    console.log(`HTTP/Socket.IO Server listening on port ${PORT}`);
});

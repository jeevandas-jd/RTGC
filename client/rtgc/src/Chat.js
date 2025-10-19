// src/Chat.js
import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';

// IMPORTANT: Replace this with the URL of your Node.js/Socket.IO server
const SERVER_URL = 'http://localhost:5000'; 
const socket = io(SERVER_URL); // Establish the connection outside the component for persistence

const Chat = () => {
    // State to hold all received messages
    const [messages, setMessages] = useState([]); 
    // State to hold the current message being typed
    const [messageInput, setMessageInput] = useState('');
    // State to hold the user's name
    const [username, setUsername] = useState('Guest-' + Math.floor(Math.random() * 1000));

    // --- 1. Connection and Event Listeners (useEffect) ---
    useEffect(() => {
        // --- EVENT LISTENER: MESSAGE HISTORY ---
        // Fired once upon connection, sends the last 50 messages from DB
        socket.on('messageHistory', (history) => {
            console.log('Received message history');
            setMessages(history);
        });

        // --- EVENT LISTENER: RECEIVE NEW MESSAGE ---
        // Fired whenever the server broadcasts a new message
        socket.on('receiveMessage', (message) => {
            console.log('Received new message:', message);
            // Append the new message to the existing list
            setMessages((prevMessages) => [...prevMessages, message]);
        });
        
        // --- EVENT LISTENER: DISCONNECT ---
        socket.on('disconnect', () => {
            console.log('Disconnected from server');
        });

        // Cleanup function: runs when the component unmounts
        return () => {
            socket.off('messageHistory');
            socket.off('receiveMessage');
            socket.off('disconnect');
            // Optional: socket.disconnect(); if you want to explicitly close connection
        };
    }, []); // Empty dependency array means this runs only once on mount

    // --- 2. Function to Send Message (Emit) ---
    const sendMessage = useCallback((e) => {
        e.preventDefault();
        
        if (messageInput.trim() === '') return;

        const messageData = {
            username: username,
            text: messageInput.trim(),
            // The server will add the timestamp and save to DB
        };
        
        // Emit the message to the server
        // The server is listening for the 'sendMessage' event
        socket.emit('sendMessage', messageData); 

        // Clear the input field
        setMessageInput('');
    }, [messageInput, username]);

    // --- 3. Render ---
    return (
        <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto', border: '1px solid #ccc' }}>
            <h1>Real-Time Socket.IO Chat 💬</h1>
            
            <div style={{ marginBottom: '10px' }}>
                <label>Your Name: </label>
                <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    style={{ padding: '5px' }}
                />
            </div>

            <div style={{ height: '300px', overflowY: 'scroll', border: '1px solid #eee', padding: '10px' }}>
                {messages.map((msg, index) => (
                    <div key={index} style={{ marginBottom: '5px' }}>
                        <strong>{msg.username}</strong> ({new Date(msg.timestamp).toLocaleTimeString()}): {msg.text}
                    </div>
                ))}
            </div>

            <form onSubmit={sendMessage} style={{ marginTop: '10px', display: 'flex' }}>
                <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Type a message..."
                    style={{ flexGrow: 1, padding: '10px' }}
                />
                <button 
                    type="submit" 
                    style={{ padding: '10px', marginLeft: '10px' }}
                    disabled={!socket.connected || messageInput.trim() === ''}
                >
                    Send
                </button>
            </form>
            <p style={{marginTop: '5px', fontSize: 'small'}}>
                Status: {socket.connected ? '✅ Connected' : '❌ Disconnected'}
            </p>
        </div>
    );
};

export default Chat;

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    maxHttpBufferSize: 1e8 // رفع الحد الأقصى لحجم البيانات ليدعم الفيديوهات (100MB)
});

const port = 3000;
let messagesHistory = [];

app.get('/', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
            <title>Chat App - MultiMedia</title>
            <style>
                * { box-sizing: border-box; margin: 0; padding: 0; }
                body { font-family: 'Segoe UI', sans-serif; background-color: #e5ddd5; display: flex; flex-direction: column; height: 100vh; overflow: hidden; }
                header { background: #075e54; color: white; padding: 15px; text-align: center; font-size: 1.2rem; }
                #chat-box { flex: 1; overflow-y: auto; padding: 15px; display: flex; flex-direction: column; gap: 12px; }
                
                .msg-container { background: white; padding: 10px; border-radius: 10px; max-width: 85%; width: fit-content; box-shadow: 0 1px 1px rgba(0,0,0,0.1); }
                .msg-user { font-size: 0.75rem; color: #128c7e; font-weight: bold; display: block; margin-bottom: 5px; }
                
                /* تنسيق الميديا */
                .chat-img { max-width: 100%; border-radius: 8px; margin-top: 5px; display: block; }
                .chat-video { max-width: 100%; border-radius: 8px; margin-top: 5px; }

                .input-area { background: #f0f0f0; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
                .inputs-row { display: flex; gap: 8px; align-items: center; }
                input[type="text"] { padding: 12px; border: 1px solid #ddd; border-radius: 25px; flex: 1; outline: none; }
                #user-name { width: 100px; flex: none; }
                
                .media-buttons { display: flex; gap: 10px; padding: 5px; }
                .file-label { background: #34b7f1; color: white; padding: 8px 15px; border-radius: 20px; cursor: pointer; font-size: 0.8rem; }
                input[type="file"] { display: none; }
                
                button#send-btn { background: #25d366; color: white; border: none; padding: 12px 25px; border-radius: 25px; cursor: pointer; font-weight: bold; }

                @media (max-width: 600px) {
                    #user-name { width: 70px; }
                }
            </style>
        </head>
        <body>
            <header>شات الوسائط المتعددة</header>
            <div id="chat-box"></div>

            <div class="input-area">
                <div class="media-buttons">
                    <label class="file-label">📷 صورة <input type="file" id="img-input" accept="image/*" onchange="sendFile('image')"></label>
                    <label class="file-label">🎥 فيديو <input type="file" id="video-input" accept="video/*" onchange="sendFile('video')"></label>
                </div>
                <div class="inputs-row">
                    <input type="text" id="user-name" placeholder="الاسم" />
                    <input type="text" id="message-input" placeholder="اكتب رسالة..." onkeypress="handleKey(event)" />
                    <button id="send-btn" onclick="sendMessage()">إرسال</button>
                </div>
            </div>

            <script src="/socket.io/socket.io.js"></script>
            <script>
                const socket = io();
                const chatBox = document.getElementById('chat-box');

                function addMessage(data) {
                    const div = document.createElement('div');
                    div.className = 'msg-container';
                    
                    let content = \`<span class="msg-user">\${data.user}</span>\`;
                    
                    if(data.type === 'text') {
                        content += \`<span class="msg-text">\${data.text}</span>\`;
                    } else if(data.type === 'image') {
                        content += \`<img src="\${data.file}" class="chat-img" />\`;
                    } else if(data.type === 'video') {
                        content += \`<video src="\${data.file}" class="chat-video" controls></video>\`;
                    }

                    div.innerHTML = content;
                    chatBox.appendChild(div);
                    chatBox.scrollTop = chatBox.scrollHeight;
                }

                socket.on('load history', (history) => {
                    chatBox.innerHTML = '';
                    history.forEach(msg => addMessage(msg));
                });

                socket.on('chat message', (data) => {
                    addMessage(data);
                });

                function sendMessage() {
                    const name = document.getElementById('user-name').value || 'مجهول';
                    const msg = document.getElementById('message-input').value;
                    if (msg.trim()) {
                        socket.emit('chat message', { user: name, text: msg, type: 'text' });
                        document.getElementById('message-input').value = '';
                    }
                }

                function sendFile(type) {
                    const name = document.getElementById('user-name').value || 'مجهول';
                    const fileInput = type === 'image' ? document.getElementById('img-input') : document.getElementById('video-input');
                    const file = fileInput.files[0];
                    
                    if (file) {
                        const reader = new FileReader();
                        reader.onload = function(e) {
                            socket.emit('chat message', { 
                                user: name, 
                                file: e.target.result, 
                                type: type 
                            });
                        };
                        reader.readAsDataURL(file);
                        fileInput.value = ''; // تفريغ الحقل بعد الإرسال
                    }
                }

                function handleKey(e) { if (e.key === 'Enter') sendMessage(); }
            </script>
        </body>
        </html>
    `);
});

io.on('connection', (socket) => {
    socket.emit('load history', messagesHistory);
    socket.on('chat message', (data) => {
        messagesHistory.push(data);
        if(messagesHistory.length > 50) messagesHistory.shift(); // حفظ آخر 50 رسالة فقط لتوفير الذاكرة
        io.emit('chat message', data);
    });
});

server.listen(port, () => {
    console.log("Server running on http://localhost:3000");
});

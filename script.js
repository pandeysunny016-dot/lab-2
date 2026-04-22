// Configuration
const CHAT_API_URL = "https://router.huggingface.co/v1/chat/completions";
const CHAT_TOKEN = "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";
const IMAGE_TOKEN = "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";
const IMAGE_API_URL = 'https://router.huggingface.co/nscale/v1/images/generations';
const IMAGE_MODEL = 'stabilityai/stable-diffusion-xl-base-1.0';
const CHAT_MODEL = "meta-llama/Llama-3.2-1B-Instruct:novita";

// State
let currentMode = 'text'; // 'text' or 'image'
let isProcessing = false;

// DOM Elements
const chatMessages = document.getElementById('chat-messages');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const modeTextBtn = document.getElementById('mode-text');
const modeImageBtn = document.getElementById('mode-image');

// Initialize
function init() {
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });

    sendBtn.addEventListener('click', handleSend);

    modeTextBtn.addEventListener('click', () => setMode('text'));
    modeImageBtn.addEventListener('click', () => setMode('image'));

    // Auto-resize textarea
    userInput.addEventListener('input', function () {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });
}

function setMode(mode) {
    currentMode = mode;
    if (mode === 'text') {
        modeTextBtn.classList.add('active');
        modeImageBtn.classList.remove('active');
        userInput.placeholder = "Message Sunny AI...";
    } else {
        modeImageBtn.classList.add('active');
        modeTextBtn.classList.remove('active');
        userInput.placeholder = "Describe the image you want to generate...";
    }
}

async function handleSend() {
    const content = userInput.value.trim();
    if (!content || isProcessing) return;

    // Clear input
    userInput.value = '';
    userInput.style.height = 'auto';

    // Add user message to UI
    addMessage('user', content);

    // Show typing indicator
    const typingId = showTypingIndicator();
    isProcessing = true;
    sendBtn.disabled = true;

    try {
        if (currentMode === 'text') {
            await processChat(content, typingId);
        } else {
            await processImage(content, typingId);
        }
    } catch (error) {
        console.error("Error:", error);
        removeTypingIndicator(typingId);
        addMessage('bot', "Sorry, I encountered an error. Please try again later.");
    } finally {
        isProcessing = false;
        sendBtn.disabled = false;
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

async function processChat(text, typingId) {
    const response = await fetch(CHAT_API_URL, {
        headers: {
            "Authorization": `Bearer ${CHAT_TOKEN}`,
            "Content-Type": "application/json",
        },
        method: "POST",
        body: JSON.stringify({
            model: CHAT_MODEL,
            messages: [
                { role: "user", content: text }
            ],
            max_tokens: 500
        }),
    });

    const result = await response.json();
    removeTypingIndicator(typingId);

    if (result.choices && result.choices[0]) {
        addMessage('bot', result.choices[0].message.content);
    } else {
        addMessage('bot', "I couldn't generate a response. Please check the API status.");
    }
}

async function processImage(prompt, typingId) {
    const response = await fetch(IMAGE_API_URL, {
        headers: {
            "Authorization": `Bearer ${IMAGE_TOKEN}`,
            "Content-Type": "application/json",
        },
        method: "POST",
        body: JSON.stringify({
            model: IMAGE_MODEL,
            prompt: prompt,
            n: 1,
            size: "1024x1024"
        }),
    });

    if (!response.ok) {
        const errorData = await response.text();
        console.error("Image API Error:", response.status, errorData);
        throw new Error(`Image generation failed: ${response.status}`);
    }

    const result = await response.json();
    removeTypingIndicator(typingId);

    if (result.data && result.data[0]) {
        const imgData = result.data[0];
        const imageUrl = imgData.url || `data:image/png;base64,${imgData.b64_json}`;
        addImageMessage('bot', imageUrl, prompt);
    } else {
        throw new Error("No image data in response.");
    }
}

function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}-message`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = content;

    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addImageMessage(role, imageUrl, prompt) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}-message`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = `Here is your generated image for: <em>"${prompt}"</em><br>`;

    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = prompt;
    img.onload = () => {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    };

    contentDiv.appendChild(img);
    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);
}

function showTypingIndicator() {
    const id = 'typing-' + Date.now();
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot-message typing-indicator';
    messageDiv.id = id;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = `
        <div class="typing">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;

    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return id;
}

function removeTypingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

// Start the app
init();

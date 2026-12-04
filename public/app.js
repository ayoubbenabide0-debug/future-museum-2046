const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const chatMessages = document.getElementById('chatMessages');
const sendButton = document.getElementById('sendButton');

let isSending = false;

// Submit message
chatForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message || isSending) return;

    await sendMessage(message);
});

// Send suggestion
function sendSuggestion(message) {
    if (isSending) return;

    messageInput.value = message;
    sendMessage(message);
}

// Display message
function addMessage(text, type) {
    const messageElement = document.createElement('div');

    messageElement.classList.add('message', type);
    messageElement.textContent = text;

    chatMessages.appendChild(messageElement);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageElement;
}

// Send message to Backend
async function sendMessage(message) {

    if (isSending) return;

    isSending = true;

    // Remove welcome screen
    const welcome = document.querySelector('.welcome-message');

    if (welcome) {
        welcome.remove();
    }

    // Display user message
    addMessage(message, 'user-message');

    messageInput.value = '';
    sendButton.disabled = true;
    sendButton.textContent = 'Thinking...';

    const loading = addMessage(
        'Museum AI is thinking...',
        'ai-message',
        'loading'
    );

    try {

        const response = await fetch('/api/chat', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                message: message
            })
        });

        const data = await response.json();

        loading.remove();

        if (!response.ok || !data.success) {
            throw new Error(data.error || 'AI request failed');
        }

        // Display AI answer
        addMessage(
            data.answer || 'No answer received.',
            'ai-message'
        );

    } catch (error) {

        loading.remove();

        addMessage(
            'Sorry! An error occurred. Please try again.',
            'ai-message'
        );

        console.error('Chat Error:', error);

    } finally {

        isSending = false;

        sendButton.disabled = false;
        sendButton.textContent = 'Send';

        messageInput.focus();
    }
}
import axios from "axios";

const API_URL = "http://localhost:5000/api/chat";

const chatWithMira = async (query, conversationId, token) => {
  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const response = await axios.post(API_URL, { query, conversationId, timezone }, config);
  return response.data;
};

const getConversations = async (token) => {
  const config = {
    headers: { Authorization: `Bearer ${token}` },
  };
  const response = await axios.get(`${API_URL}/conversations`, config);
  return response.data;
};

const getConversation = async (id, token) => {
  const config = {
    headers: { Authorization: `Bearer ${token}` },
  };
  const response = await axios.get(`${API_URL}/conversations/${id}`, config);
  return response.data;
};

const deleteConversation = async (id, token) => {
  const config = {
    headers: { Authorization: `Bearer ${token}` },
  };
  const response = await axios.delete(`${API_URL}/conversations/${id}`, config);
  return response.data;
};

const streamChatWithMira = async (query, conversationId, token, { onStart, onChunk, onDone, onError }) => {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
        "Accept": "text/event-stream",
      },
      body: JSON.stringify({ query, conversationId, timezone, stream: true }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop(); // keep the last incomplete chunk in buffer

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const jsonStr = line.replace("data: ", "").trim();
          if (!jsonStr) continue;
          try {
            const data = JSON.parse(jsonStr);
            if (data.type === "start" && onStart) {
              onStart(data);
            } else if (data.type === "chunk" && onChunk) {
              onChunk(data.text);
            } else if (data.type === "done" && onDone) {
              onDone(data);
            }
          } catch (e) {
            console.error("Error parsing SSE JSON:", e, jsonStr);
          }
        }
      }
    }
  } catch (err) {
    if (onError) onError(err);
    else throw err;
  }
};

const chatService = {
  chatWithMira,
  streamChatWithMira,
  getConversations,
  getConversation,
  deleteConversation,
};

export default chatService;

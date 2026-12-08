// Django backend URL
const API_URL = "http://127.0.0.1:8000/api";

// Function to send requests to Django
async function apiRequest(endpoint, method = "GET", data = null) {

    const options = {
        method: method,
        headers: {
            "Content-Type": "application/json"
        }
    };

    // Attach JWT token if available
    const token = localStorage.getItem("accessToken");

    if (token) {
        options.headers["Authorization"] = `Bearer ${token}`;
    }

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(API_URL + endpoint, options);

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                Object.values(result).flat().join(", ") ||
                "Something went wrong"
            );
        }

        return result;

    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
}
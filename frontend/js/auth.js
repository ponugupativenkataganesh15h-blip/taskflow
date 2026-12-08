// REGISTRATION

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const username = document.getElementById("username").value;
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const message = document.getElementById("message");

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match!";
            message.style.color = "red";
            return;
        }

        try {

            const result = await apiRequest(
                "/auth/register/",
                "POST",
                {
                    username: username,
                    email: email,
                    password: password
                }
            );

            message.textContent = "Registration successful!";
            message.style.color = "green";

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1000);

        } catch (error) {

            message.textContent = error.message;
            message.style.color = "red";

        }

    });

}


// LOGIN

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const username = document.getElementById("loginUsername").value;
        const password = document.getElementById("loginPassword").value;

        const message = document.getElementById("message");

        try {

            const result = await apiRequest(
                "/auth/login/",
                "POST",
                {
                    username: username,
                    password: password
                }
            );

            // Save JWT tokens
            localStorage.setItem("accessToken", result.access);
            localStorage.setItem("refreshToken", result.refresh);

            message.textContent = "Login successful!";
            message.style.color = "green";

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1000);

        } catch (error) {

            message.textContent = "Invalid username or password!";
            message.style.color = "red";

        }

    });

}
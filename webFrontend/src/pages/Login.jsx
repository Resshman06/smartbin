import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  // Handle Login
  const handleLogin = (e) => {
    e.preventDefault();

    // Temporary hardcoded login
    if (username === "admin" && password === "123456") {
      localStorage.setItem("isLoggedIn", "true");

      // Redirect to Dashboard
      navigate("/");
    } else {
      setError("Invalid username or password.");
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">

        {/* Logo and Heading */}
        <div className="login-header">
          <div className="login-logo">
            <i className="fas fa-recycle"></i>
          </div>

          <h1>SmartBin</h1>
          <p>Smart Waste Management System</p>
        </div>

        {/* Login Form */}
        <form className="login-form" onSubmit={handleLogin}>
          <h2>Welcome Back</h2>
          <p className="login-subtitle">Please login to access your account.</p>
          {error && (<div className="login-error">{error}</div>)}

          {/* Username */}
          <div className="login-input-group">
            <label>Username</label>
            <div className="login-input-wrapper">
              <i className="fas fa-user"></i>
              <input type="text" placeholder="Enter your username" value={username} onChange={(e) => {setUsername(e.target.value);setError("");}} required/>
            </div>
          </div>

        {/* Password */}
          <div className="login-input-group">
            <label>Password</label>
            <div className="login-input-wrapper">
              <i className="fas fa-lock"></i>
              <input type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={(e) => { setPassword(e.target.value); setError("");            
              }}required/>
              <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`} onClick={() => setShowPassword(!showPassword)}></i>
            </div>
          </div>
          <button type="submit" className="login-button">Login <i className="fas fa-arrow-right"></i></button>
        </form>
      </div>
    </div>
  );
}

export default Login;
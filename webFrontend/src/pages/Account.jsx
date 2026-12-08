import "./Account.css";

function Account() {
  return (
    <div className="account-page">
      {/* Hardcoded Account Page */}
      {/* Page Header */}
      <div className="dashboard-header">
        <div>
          <h1>My Account</h1>
          <p>View your account information</p>
        </div>
      </div>

      {/* Account Information */}
      <div className="account-panel">
        <div className="account-profile">
          <div className="account-avatar">
            <i className="fa-solid fa-user"></i>
          </div>

          <div>
            <h2>Admin</h2>
            <p>System Administrator</p>
          </div>
        </div>

        <div className="account-divider"></div>

        <div className="account-details">
          <div className="account-detail-item">
            <label>Username</label>
            <p>admin</p>
          </div>

          <div className="account-detail-item">
            <label>Role</label>
            <p>Administrator</p>
          </div>

          <div className="account-detail-item">
            <label>System</label>
            <p>Smart Waste Management System</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Account;
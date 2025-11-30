import React from 'react';
import './App.css';
import SymptomSearch from './components/SymptomSearch';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>Health Chatbot</h1>
        <p className="subtitle">Search treatments by symptoms</p>
      </header>
      
      <main className="container mt-4">
        <SymptomSearch />
      </main>
      
      <footer className="footer mt-5 pt-4 pb-3 border-top">
        <div className="container text-center">
          <div className="row">
            <div className="col-md-4 mb-3">
              <h6>About</h6>
              <p className="text-muted small">
                Natural health treatment finder using Homeopathy, Ayurveda, and Home Remedies
              </p>
            </div>
            <div className="col-md-4 mb-3">
              <h6>Disclaimer</h6>
              <p className="text-muted small">
                This tool provides information only. Always consult healthcare professionals.
              </p>
            </div>
            <div className="col-md-4 mb-3">
              <h6>Features</h6>
              <p className="text-muted small">
                ✓ Fuzzy matching<br/>
                ✓ Word order flexible<br/>
                ✓ Multiple treatments
              </p>
            </div>
          </div>
          <hr className="my-3" />
          <p className="text-muted small mb-0">
            © 2025 Health Chatbot | Version 1.0 | Made with ❤️
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;

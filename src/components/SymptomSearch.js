import React, { useState, useEffect } from 'react';

const SymptomSearch = () => {
  const [symptoms, setSymptoms] = useState('');
  const [treatmentType, setTreatmentType] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [commonSymptoms, setCommonSymptoms] = useState([]);
  const [language, setLanguage] = useState('en');
  
  // Fetch symptoms with language support
  useEffect(() => {
    const fetchSymptoms = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/get_all_symptoms`);
        if (response.ok) {
          const data = await response.json();
          setCommonSymptoms(data.symptoms || []);
        }
      } catch (err) {
        console.error('Failed to fetch symptoms:', err);
        setCommonSymptoms(['fever', 'headache', 'cough', 'cold', 'pain', 'nausea', 'बुखार', 'सिरदर्द', 'खांसी']);
      }
    };
    
    fetchSymptoms();
  }, [language]);

  // Handle symptom input changes and show suggestions
  const handleSymptomChange = (e) => {
    let value = e.target.value;
    
    // Auto-replace partial matches with complete symptoms
    const parts = value.split(',');
    const processedParts = parts.map((part, index) => {
      const trimmed = part.trim();
      const trimmedLower = trimmed.toLowerCase();
      
      // If this is not the last part (user finished typing it), try to auto-complete
      if (index < parts.length - 1 && trimmed.length >= 1) {
        // For Hindi text, use direct comparison without case conversion
        const exactMatch = commonSymptoms.find(symptom => 
          symptom === trimmed || symptom.toLowerCase() === trimmedLower
        );
        if (exactMatch) return exactMatch;
        
        // For partial matches in Hindi, use includes instead of startsWith
        const partialMatch = commonSymptoms.find(symptom => {
          const symptomLower = symptom.toLowerCase();
          return (symptom.startsWith(trimmed) || 
                 symptomLower.includes(trimmedLower)) && 
                 symptom.length > trimmed.length;
        });
        if (partialMatch) return partialMatch;
      }
      
      return trimmed; // Return original case for Hindi text
    });
    
    value = processedParts.join(', ');
    setSymptoms(value);
    
    // Get the last symptom being typed (after last comma)
    const lastSymptom = value.split(',').pop().trim();
    const lastSymptomLower = lastSymptom.toLowerCase();
    
    // Show suggestions if typing at least 1 character OR show popular symptoms when empty
    if (commonSymptoms.length > 0) {
      if (lastSymptom.length >= 1) {
      const filtered = commonSymptoms.filter(symptom => {
        const symptomLower = symptom.toLowerCase();
        
        // Improved matching logic for better suggestions
        return symptom.startsWith(lastSymptom) || 
               symptomLower.startsWith(lastSymptomLower) ||
               symptomLower.includes(lastSymptomLower) ||
               symptomLower.includes(' ' + lastSymptomLower) ||
               // Check if any word in the symptom starts with the input
               symptom.split(' ').some(word => 
                 word.toLowerCase().startsWith(lastSymptomLower)
               ) ||
               // For partial matches (minimum 2 characters)
               (lastSymptom.length >= 2 && 
                symptomLower.includes(lastSymptomLower));
      });
      
      // Sort suggestions with better matches first
      const sortedSuggestions = filtered.sort((a, b) => {
        const aLower = a.toLowerCase();
        const bLower = b.toLowerCase();
        
        // Exact start match gets highest priority
        if (aLower.startsWith(lastSymptomLower) && !bLower.startsWith(lastSymptomLower)) return -1;
        if (bLower.startsWith(lastSymptomLower) && !aLower.startsWith(lastSymptomLower)) return 1;
        
        // Word start match gets second priority
        const aWordStart = a.split(' ').some(word => word.toLowerCase().startsWith(lastSymptomLower));
        const bWordStart = b.split(' ').some(word => word.toLowerCase().startsWith(lastSymptomLower));
        if (aWordStart && !bWordStart) return -1;
        if (bWordStart && !aWordStart) return 1;
        
        // Shorter symptoms get preference for same match type
        return a.length - b.length;
      });
      
      setSuggestions(sortedSuggestions.slice(0, 12)); // Show up to 12 suggestions
      } else {
        // Show popular symptoms when no input
        const popularSymptoms = commonSymptoms.filter(symptom => 
          ['fever', 'headache', 'cough', 'cold', 'nausea', 'pain', 'fatigue', 'dizziness', 
           'बुखार', 'सिरदर्द', 'खांसी', 'जुकाम', 'दर्द'].includes(symptom.toLowerCase())
        );
        setSuggestions(popularSymptoms.slice(0, 8));
      }
    } else {
      setSuggestions([]);
    }
  };
  
  // Add suggestion to input
  const addSuggestion = (suggestion) => {
    const parts = symptoms.split(',');
    parts[parts.length - 1] = suggestion;
    setSymptoms(parts.join(', ') + ', ');
    setSuggestions([]);
  };

  // Clean symptoms by removing invalid entries and duplicates
  const cleanSymptoms = (symptomsString) => {
    const MIN_SYMPTOM_LENGTH = 2; // Reduced for Hindi support
    let symptomsList = symptomsString.split(',')
      .map(s => s.trim())
      .filter(s => {
        // For Hindi text, check if it contains any non-whitespace characters
        const hasNonWhitespace = /[^\s]/.test(s);
        return s.length >= MIN_SYMPTOM_LENGTH && hasNonWhitespace;
      });
    
    // Filter to only include valid symptoms from our list (case-insensitive for English only)
    const validSymptoms = symptomsList.filter(s => {
      // For Hindi, we'll be more lenient with matching
      const isHindi = /[\u0900-\u097F]/.test(s);
      if (isHindi) {
        // For Hindi, check if any symptom contains this text or is contained within it
        return commonSymptoms.some(cs => 
          cs.includes(s) || s.includes(cs) ||
          cs.toLowerCase().includes(s.toLowerCase()) ||
          s.toLowerCase().includes(cs.toLowerCase())
        );
      } else {
        // For English, do case-insensitive matching
        return commonSymptoms.some(cs => 
          cs.toLowerCase() === s.toLowerCase()
        );
      }
    });
    
    // Remove partial matches when complete matches exist
    const finalSymptoms = [];
    for (const symptom of validSymptoms) {
      const isPartialMatch = validSymptoms.some(other => {
        if (other === symptom) return false;
        
        const isHindi = /[\u0900-\u097F]/.test(symptom);
        if (isHindi) {
          // For Hindi, consider it a partial match if one contains the other
          return (other.includes(symptom) || symptom.includes(other)) && 
                 other.length > symptom.length;
        } else {
          // For English, do case-insensitive comparison
          return (other.toLowerCase().includes(symptom.toLowerCase())) && 
                 other.length > symptom.length;
        }
      });
      
      if (!isPartialMatch) {
        // Preserve the original case from commonSymptoms if possible
        const exactMatch = commonSymptoms.find(cs => 
          cs.toLowerCase() === symptom.toLowerCase()
        );
        finalSymptoms.push(exactMatch || symptom);
      }
    }
    
    // Remove duplicates while preserving order and case
    const uniqueSymptoms = [];
    const seen = new Set();
    for (const symptom of finalSymptoms) {
      const lower = symptom.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        uniqueSymptoms.push(symptom);
      }
    }
    
    return uniqueSymptoms;
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    
    // Clean the symptoms before processing
    const cleanedSymptoms = cleanSymptoms(symptoms);
    
    // Clear previous results and errors
    setResults([]);
    setError('');
    setHasSearched(true);
    setIsLoading(true);
    setSuggestions([]);
    
    try {
      // Join cleaned symptoms with commas for the API call
      const symptomsQuery = cleanedSymptoms.join(',');
      console.log('Sending symptoms:', symptomsQuery);
      
      const response = await fetch(
        `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/search_by_symptoms?symptoms=${encodeURIComponent(symptomsQuery)}&treatment_type=${treatmentType}&lang=${language}`
      );
      
      const data = await response.json();
      console.log('API Response:', data);
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch results');
      }
      
      // Handle error responses
      if (data.error) {
        const errorMessage = language === 'hi' ? 
          (data.hindi_error || data.error) : 
          data.error;
        
        // If we have suggested terms, show them to the user
        if (data.suggested_terms || data.suggested_pairs) {
          setError(
            <>
              <div>{errorMessage}</div>
              <div className="mt-2">
                <strong>{language === 'hi' ? 'सुझाव:' : 'Suggestions:'}</strong>
                <div className="d-flex flex-wrap gap-2 mt-2">
                  {(data.suggested_pairs || data.suggested_terms || []).map((suggestion, index) => (
                    <button
                      key={index}
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => setSymptoms(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </>
          );
        } else {
          setError(errorMessage);
        }
        setResults([]);
        return;
      }
      
      // If we have results, display them
      if (data.results && data.results.length > 0) {
        setResults(data.results);
      } else {
        setError(language === 'hi' ? 
          'कोई परिणाम नहीं मिला। कृपया अलग लक्षण आज़माएं।' : 
          'No matching treatments found. Try different symptoms or check spelling.'
        );
        setResults([]);
      }
    } catch (err) {
      setError('Unable to connect to server. Please check your connection and try again.');
      console.error('Error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Function to clean and display symptoms
  const displayCleanedSymptoms = (symptomsText) => {
    const cleaned = cleanSymptoms(symptomsText);
    return cleaned.length > 0 ? cleaned.join(', ') : 'No valid symptoms entered';
  };

  return (
    <div className="symptom-search">
      {/* Medical Disclaimer */}
      <div className="alert alert-warning mb-4">
        <i className="fas fa-exclamation-triangle me-2"></i>
        <strong>Medical Disclaimer:</strong> This chatbot provides general health information only. 
        Always consult a qualified healthcare professional for medical advice.
      </div>
      
      {/* Language Selector */}
      <div className="d-flex justify-content-end mb-3">
        <select 
          className="form-select" 
          style={{width: 'auto'}}
          value={language} 
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option value="en">English</option>
          <option value="hi">हिंदी</option>
        </select>
      </div>
      
      <h2><i className="fas fa-stethoscope me-2"></i>
        {language === 'hi' ? 'लक्षणों के आधार पर उपचार खोजें' : 'Search Treatments by Symptoms'}
      </h2>
      <p className="text-muted mb-4">
        {language === 'hi' ? 'अपने लक्षण बताएं और हम प्राकृतिक उपचार विकल्प सुझाएंगे' : 'Describe your symptoms and we\'ll suggest natural treatment options'}
      </p>
      
      <form onSubmit={handleSearch}>
        <div className="form-group position-relative">
          <label htmlFor="symptoms">
            <i className="fas fa-notes-medical me-2"></i>
            {language === 'hi' ? 'अपने लक्षण दर्ज करें (अल्पविराम से अलग करें):' : 'Enter your symptoms (comma-separated):'}
          </label>
          <input
            type="text"
            id="symptoms"
            value={symptoms}
            onChange={handleSymptomChange}
            placeholder={language === 'hi' ? 'जैसे: बुखार, सिरदर्द, शरीर दर्द' : 'e.g., fever, headache, body pain'}
            className="form-control"
            autoComplete="off"
          />
          
          {/* Suggestions Dropdown */}
          {suggestions.length > 0 && (
            <div className="suggestions-dropdown">
              {suggestions.map((suggestion, index) => (
                <div 
                  key={index} 
                  className="suggestion-item"
                  onClick={() => addSuggestion(suggestion)}
                >
                  <i className="fas fa-plus-circle me-2"></i>
                  {suggestion}
                </div>
              ))}
            </div>
          )}
          
          <small className="form-text text-muted">
            💡 <strong>{language === 'hi' ? 'आवश्यक:' : 'Required:'}</strong> 
            {language === 'hi' ? 'सटीक परिणामों के लिए कम से कम 2 लक्षण दर्ज करें' : 'Enter at least 2 symptoms for accurate results'}
          </small>
        </div>
        
        <div className="form-group">
          <label htmlFor="treatmentType">
            {language === 'hi' ? 'उपचार का प्रकार:' : 'Treatment Type:'}
          </label>
          <select
            id="treatmentType"
            value={treatmentType}
            onChange={(e) => setTreatmentType(e.target.value)}
            className="form-control"
          >
            <option value="all">{language === 'hi' ? 'सभी प्रकार' : 'All Types'}</option>
            <option value="homeopathy">{language === 'hi' ? 'होम्योपैथी' : 'Homeopathy'}</option>
            <option value="ayurveda">{language === 'hi' ? 'आयुर्वेद' : 'Ayurveda'}</option>
            <option value="remedy">{language === 'hi' ? 'घरेलू उपचार' : 'Home Remedy'}</option>
          </select>
        </div>
        
        <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
          {isLoading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
              {language === 'hi' ? 'उपचार खोज रहे हैं...' : 'Searching treatments...'}
            </>
          ) : (
            <>
              <i className="fas fa-search me-2"></i>
              {language === 'hi' ? 'उपचार खोजें' : 'Find Treatments'}
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="alert alert-danger mt-3">
          <i className="fas fa-exclamation-circle me-2"></i>
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="results mt-4">
          <div className="skeleton-loader">
            <div className="skeleton-card"></div>
            <div className="skeleton-card"></div>
            <div className="skeleton-card"></div>
          </div>
        </div>
      )}
      
      {results.length > 0 && (
        <div className="results mt-4">
          <div className="alert alert-info">
            <i className="fas fa-info-circle me-2"></i>
            <strong>Showing top {results.length} high-confidence matches (75-90%+)</strong> - Adaptive accuracy based on available data. 
            Results are sorted by best match first.
          </div>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3>
              <i className="fas fa-list-alt me-2"></i>
              Top {results.length} Treatment{results.length > 1 ? 's' : ''}
            </h3>
            <span className="badge bg-success">Best Matches</span>
          </div>
          {results.map((result, index) => (
            <div key={index} className="card mb-3 result-card">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <h5 className="card-title">
                      <i className="fas fa-disease me-2"></i>
                      {result.disease}
                    </h5>
                    {result.confidence && (
                      <div className="confidence-bar mb-2">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="small text-muted">Match Confidence:</span>
                          <span className={`badge ${result.confidence >= 80 ? 'bg-success' : result.confidence >= 50 ? 'bg-warning' : 'bg-secondary'}`}>
                            {result.confidence}%
                          </span>
                        </div>
                        <div className="progress" style={{height: '8px'}}>
                          <div 
                            className={`progress-bar ${result.confidence >= 80 ? 'bg-success' : result.confidence >= 50 ? 'bg-warning' : 'bg-secondary'}`}
                            role="progressbar" 
                            style={{width: `${result.confidence}%`}}
                            aria-valuenow={result.confidence} 
                            aria-valuemin="0" 
                            aria-valuemax="100"
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>
                  <span className={`badge ${result.type === 'homeopathy' ? 'bg-primary' : result.type === 'ayurveda' ? 'bg-success' : 'bg-info'}`}>
                    {result.type === 'homeopathy' ? 'Homeopathy' : 
                     result.type === 'ayurveda' ? 'Ayurveda' : 'Home Remedy'}
                  </span>
                </div>
                
                <p className="card-text">
                  <strong><i className="fas fa-check-circle me-1 text-success"></i>Matched Symptoms:</strong> 
                  <span className="badge bg-light text-dark ms-2">
                    {result.match_count} of {result.total_symptoms_searched} symptoms
                  </span>
                </p>
                <div className="matched-symptoms-list">
                  {result.matched_symptoms.map((symptom, idx) => (
                    <span key={idx} className="badge bg-success me-1 mb-1">
                      <i className="fas fa-check me-1"></i>{symptom}
                    </span>
                  ))}
                </div>
                
                {result.type === 'home_remedy' ? (
                  <p className="card-text">
                    <strong>{language === 'hi' ? 'उपाय:' : 'Remedy:'}</strong> {result.remedy || result.medicine}
                  </p>
                ) : (
                  <p className="card-text">
                    <strong>{language === 'hi' ? 'दवा:' : 'Medicine:'}</strong> {result.medicine}
                  </p>
                )}
                
                {result.dosage && result.dosage !== 'Not specified' && result.dosage !== 'निर्दिष्ट नहीं' && (
                  <p className="card-text">
                    <strong><i className="fas fa-pills me-1"></i>{language === 'hi' ? 'खुराक/उपयोग:' : 'Dosage/Usage:'}</strong> {result.dosage}
                  </p>
                )}
                
                {result.preparation && result.preparation !== '' && (
                  <p className="card-text">
                    <strong><i className="fas fa-mortar-pestle me-1"></i>{language === 'hi' ? 'तैयारी:' : 'Preparation:'}</strong> {result.preparation}
                  </p>
                )}
                
                {result.possible_causes && result.possible_causes !== '' && (
                  <p className="card-text">
                    <strong><i className="fas fa-question-circle me-1"></i>{language === 'hi' ? 'संभावित कारण:' : 'Possible Causes:'}</strong> {result.possible_causes}
                  </p>
                )}
                
                {result.home_tips && result.home_tips !== '' && (
                  <p className="card-text">
                    <strong><i className="fas fa-home me-1"></i>{language === 'hi' ? 'घरेलू सुझाव:' : 'Home Tips:'}</strong> {result.home_tips}
                  </p>
                )}
                
                {result.precautions && result.precautions !== '' && (
                  <p className="card-text">
                    <strong><i className="fas fa-exclamation-triangle me-1"></i>{language === 'hi' ? 'सावधानियां:' : 'Precautions:'}</strong> {result.precautions}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      
      {results.length === 0 && !isLoading && hasSearched && !error && (
        <div className="alert alert-warning mt-4">
          <i className="fas fa-exclamation-triangle me-2"></i>
          <strong>No high-confidence matches found.</strong> This means:
          <ul className="mb-0 mt-2">
            <li>No diseases match enough of your symptoms with high confidence</li>
            <li>Try: Adding more specific symptoms, checking spelling, or different descriptions</li>
            <li><strong>Important:</strong> Consult a healthcare professional for accurate diagnosis</li>
          </ul>
        </div>
      )}
      
      {!hasSearched && !isLoading && (
        <div className="text-center mt-5 text-muted">
          <i className="fas fa-search fa-3x mb-3"></i>
          <p className="lead">Enter at least 2 symptoms for accurate results</p>
          <p className="small">Example: "fever, headache" or "stomach pain, nausea"</p>
        </div>
      )}
    </div>
  );
};

export default SymptomSearch;

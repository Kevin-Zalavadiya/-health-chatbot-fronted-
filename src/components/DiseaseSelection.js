import React, { useState, useEffect } from 'react';

const DiseaseSelection = () => {
  const [treatmentType, setTreatmentType] = useState('homeopathy');
  const [diseases, setDiseases] = useState([]);
  const [selectedDisease, setSelectedDisease] = useState('');
  const [symptoms, setSymptoms] = useState([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [treatment, setTreatment] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch diseases when treatment type changes
  useEffect(() => {
    fetchDiseases();
    setSelectedDisease('');
    setSymptoms([]);
    setSelectedSymptoms([]);
    setTreatment(null);
  }, [treatmentType]);

  const fetchDiseases = async () => {
    try {
      const response = await fetch(`http://localhost:8001/get_diseases?type=${treatmentType}`);
      const data = await response.json();
      setDiseases(data.diseases || []);
    } catch (err) {
      setError('Failed to fetch diseases');
      console.error(err);
    }
  };

  const handleDiseaseSelect = async (disease) => {
    setSelectedDisease(disease);
    setSelectedSymptoms([]);
    setTreatment(null);
    setError('');
    
    try {
      const response = await fetch(
        `http://localhost:8001/get_symptoms?disease=${encodeURIComponent(disease)}&type=${treatmentType}`
      );
      const data = await response.json();
      
      if (data.error) {
        setError(data.error);
        return;
      }
      
      setSymptoms(data.symptoms || []);
    } catch (err) {
      setError('Failed to fetch symptoms');
      console.error(err);
    }
  };

  const handleSymptomToggle = (symptom) => {
    setSelectedSymptoms(prev => 
      prev.includes(symptom)
        ? prev.filter(s => s !== symptom)
        : [...prev, symptom]
    );
  };

  const handleGetTreatment = async () => {
    if (selectedSymptoms.length === 0) {
      setError('Please select at least 1 symptom');
      return;
    }

    setIsLoading(true);
    setError('');
    
    try {
      const queryParams = selectedSymptoms.map(s => `selected_symptoms=${encodeURIComponent(s)}`).join('&');
      const response = await fetch(
        `http://localhost:8001/get_treatment?disease=${encodeURIComponent(selectedDisease)}&type=${treatmentType}&${queryParams}`
      );
      const data = await response.json();
      
      if (data.error) {
        setError(data.error);
        return;
      }
      
      setTreatment(data);
    } catch (err) {
      setError('Failed to fetch treatment');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="disease-selection">
      <h2>Disease-Based Search</h2>
      
      {/* Step 1: Select Treatment Type */}
      <div className="form-group">
        <label htmlFor="treatmentType">Select Treatment Type:</label>
        <select
          id="treatmentType"
          value={treatmentType}
          onChange={(e) => setTreatmentType(e.target.value)}
          className="form-control"
        >
          <option value="homeopathy">Homeopathy</option>
          <option value="ayurveda">Ayurveda</option>
          <option value="remedy">Home Remedy</option>
        </select>
      </div>

      {/* Step 2: Select Disease */}
      <div className="form-group">
        <label htmlFor="disease">Select Disease:</label>
        <select
          id="disease"
          value={selectedDisease}
          onChange={(e) => handleDiseaseSelect(e.target.value)}
          className="form-control"
        >
          <option value="">-- Choose a disease --</option>
          {diseases.map((disease, index) => (
            <option key={index} value={disease}>{disease}</option>
          ))}
        </select>
      </div>

      {/* Step 3: Select Symptoms */}
      {symptoms.length > 0 && (
        <div className="form-group">
          <label>Select Your Symptoms:</label>
          <div className="symptoms-list">
            {symptoms.map((symptom, index) => (
              <div key={index} className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input"
                  id={`symptom-${index}`}
                  checked={selectedSymptoms.includes(symptom)}
                  onChange={() => handleSymptomToggle(symptom)}
                />
                <label className="form-check-label" htmlFor={`symptom-${index}`}>
                  {symptom}
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Get Treatment Button */}
      {symptoms.length > 0 && (
        <button
          onClick={handleGetTreatment}
          className="btn btn-primary"
          disabled={isLoading || selectedSymptoms.length === 0}
        >
          {isLoading ? 'Loading...' : 'Get Treatment'}
        </button>
      )}

      {/* Error Message */}
      {error && <div className="alert alert-danger mt-3">{error}</div>}

      {/* Treatment Result */}
      {treatment && (
        <div className="card mt-4">
          <div className="card-body">
            <h5 className="card-title">{treatment.disease}</h5>
            <h6 className="card-subtitle mb-2 text-muted">
              {treatmentType === 'homeopathy' ? 'Homeopathy Treatment' : 
               treatmentType === 'ayurveda' ? 'Ayurveda Treatment' : 'Home Remedy'}
            </h6>
            
            <p className="card-text">
              <strong>Selected Symptoms:</strong> {treatment.symptoms.join(', ')}
            </p>
            
            {(treatmentType === 'homeopathy' || treatmentType === 'ayurveda') ? (
              <p className="card-text">
                <strong>Medicine:</strong> {treatment.medicine}
              </p>
            ) : (
              <>
                <p className="card-text">
                  <strong>Remedy:</strong> {treatment.home_remedy}
                </p>
                <p className="card-text">
                  <strong>Preparation:</strong> {treatment.preparation}
                </p>
              </>
            )}
            
            {treatment.source && treatment.source !== 'Not specified' && (
              <p className="card-text">
                <small className="text-muted">Source: {treatment.source}</small>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DiseaseSelection;

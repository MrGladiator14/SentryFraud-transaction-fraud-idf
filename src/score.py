import os
import logging
import json
import pandas as pd
import joblib

# Import Azure ML Monitoring Collector with a local mock fallback
try:
    from azureml.ai.monitoring import Collector
except ImportError:
    class Collector:
        def __init__(self, name):
            self.name = name
        def collect(self, data, context=None):
            logging.info(f"[Mock Collector: {self.name}] Collected {len(data)} rows.")
            return "mock-context-id"

def init():
    global model, inputs_collector, outputs_collector
    logging.info("Initializing score.py script")
    
    # 1. Determine the path to the model file
    model_dir = os.getenv("AZUREML_MODEL_DIR", "")
    
    # Define candidate paths for model.pkl
    candidate_paths = [
        os.path.join(model_dir, "fraud-classification_", "model.pkl"),
        os.path.join(model_dir, "model.pkl"),
        os.path.join(os.getcwd(), "fraud-classification_", "model.pkl")
    ]
    
    model_path = None
    for path in candidate_paths:
        if os.path.exists(path):
            model_path = path
            break
            
    if model_path is None:
        raise FileNotFoundError(
            f"Could not find model.pkl in any of the search paths: {candidate_paths}. "
            f"Contents of model_dir '{model_dir}': {os.listdir(model_dir) if os.path.exists(model_dir) else 'Dir not found'}"
        )
        
    logging.info(f"Loading model from: {model_path}")
    model = joblib.load(model_path)
    logging.info("Model loaded successfully")
    
    # 2. Initialize the collectors for input and output data collection
    inputs_collector = Collector(name="model_inputs")
    outputs_collector = Collector(name="model_outputs")
    logging.info("Data collectors initialized successfully")

def run(raw_data):
    logging.info("Prediction request received")
    try:
        # Parse incoming JSON payload
        # Standard input is expected to be a JSON string like:
        # {"data": [{"Transaction_ID": "TXN_100000", ...}]} or just a list
        payload = json.loads(raw_data)
        
        if isinstance(payload, dict) and "data" in payload:
            input_records = payload["data"]
        elif isinstance(payload, list):
            input_records = payload
        else:
            input_records = [payload]
            
        # Convert records to DataFrame matching model signature columns
        input_df = pd.DataFrame(input_records)
        
        # Log input features for drift/monitoring
        context = inputs_collector.collect(input_df)
        
        # Run prediction
        predictions = model.predict(input_df)
        predictions_list = predictions.tolist()
        
        # Log output predictions for drift/monitoring
        output_df = pd.DataFrame({"prediction": predictions_list})
        outputs_collector.collect(output_df, context)
        
        # Return serialized JSON output
        return json.dumps({"predictions": predictions_list})
        
    except Exception as e:
        error_message = f"Error during scoring: {str(e)}"
        logging.error(error_message)
        return json.dumps({"error": error_message})

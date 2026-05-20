import sys
import os
import json
import pandas as pd
import logging

# Set up logging to stdout
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

def test_local_scoring():
    logging.info("Starting local scoring validation test")
    
    # 1. Load sample data from transaction_risk_dataset.csv
    csv_path = "transaction_risk_dataset.csv"
    if not os.path.exists(csv_path):
        logging.error(f"Could not find {csv_path} at path {os.path.abspath(csv_path)}")
        sys.exit(1)
        
    df = pd.read_csv(csv_path)
    logging.info(f"Loaded dataset with shape {df.shape}")
    
    # Extract first 5 rows and drop target label 'Risk_Label' to simulate inference payload
    features_df = df.drop(columns=["Risk_Label"]).head(5)
    
    # AutoML models may require columns to have exact types. Let's inspect the types
    # Location_Match in the CSV has "Yes"/"No" strings, but the MLmodel signature has type boolean.
    # Let's map Location_Match to boolean to align with the MLmodel signature!
    # "Yes" -> True, "No" -> False
    if "Location_Match" in features_df.columns:
        features_df["Location_Match"] = features_df["Location_Match"].map({"Yes": True, "No": False})
    
    records = features_df.to_dict(orient="records")
    logging.info(f"Sample request payload records:\n{json.dumps(records, indent=2)}")
    
    # 2. Import score script and run init
    import score
    logging.info("Calling score.init()")
    score.init()
    
    # 3. Perform prediction
    logging.info("Calling score.run()")
    payload = {"data": records}
    raw_response = score.run(json.dumps(payload))
    
    logging.info(f"Raw Response: {raw_response}")
    
    # 4. Validate output
    response = json.loads(raw_response)
    if "predictions" in response:
        logging.info("SUCCESS: Predictions generated successfully!")
        logging.info(f"Predictions: {response['predictions']}")
    else:
        logging.error(f"FAILED: scoring failed with response: {response}")
        sys.exit(1)

if __name__ == "__main__":
    test_local_scoring()

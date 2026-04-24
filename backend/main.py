from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import torch
import torch.nn as nn
import numpy as np
import joblib
import os

app = FastAPI(title="Heart Disease Predictor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PatientData(BaseModel):
    age: float
    gender: int
    height: float
    weight: float
    ap_hi: float
    ap_lo: float
    cholesterol: int
    gluc: int
    smoke: int
    alco: int
    active: int

class TabularTransformer(nn.Module):
    def __init__(self, num_features):
        super(TabularTransformer, self).__init__()

        self.embedding = nn.Linear(num_features, 128)

        encoder_layer = nn.TransformerEncoderLayer(
            d_model=128,
            nhead=8,
            dim_feedforward=256,
            dropout=0.2,
            batch_first=True
        )

        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=3)

        self.fc = nn.Sequential(
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(64, 1)
        )

    def forward(self, x):
        x = self.embedding(x)
        x = x.unsqueeze(1)
        x = self.transformer(x)
        x = x.squeeze(1)
        return torch.sigmoid(self.fc(x))

model = None
scaler = None
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

@app.on_event("startup")
def load_artifacts():
    global model, scaler
    model_path = "model.pth"
    scaler_path = "scaler.pkl"
    
    if os.path.exists(model_path) and os.path.exists(scaler_path):
        print("Loading existing model and scaler...")
        scaler = joblib.load(scaler_path)
        
        # We know there are 11 features
        model = TabularTransformer(11).to(device)
        model.load_state_dict(torch.load(model_path, map_location=device))
        model.eval()
    else:
        print("Model or scaler not found! Please run train.py first.")

@app.post("/predict")
def predict_heart_disease(data: PatientData):
    if model is None or scaler is None:
        raise HTTPException(status_code=503, detail="Model is not loaded. Please train the model first.")
        
    try:
        # Features array in exact order
        features = np.array([[
            data.age,
            data.gender,
            data.height,
            data.weight,
            data.ap_hi,
            data.ap_lo,
            data.cholesterol,
            data.gluc,
            data.smoke,
            data.alco,
            data.active
        ]])
        
        # Scale
        scaled_features = scaler.transform(features)
        
        # Convert to tensor
        input_tensor = torch.tensor(scaled_features, dtype=torch.float32).to(device)
        
        with torch.no_grad():
            prediction = model(input_tensor)
            prob = prediction.item()
            result = 1 if prob > 0.5 else 0
            
        return {
            "prediction": result,
            "probability": prob,
            "message": "Heart Disease Detected" if result == 1 else "No Heart Disease"
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/")
def read_root():
    return {"message": "Heart Disease Predictor API is running."}

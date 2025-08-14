from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="Sistema Imobiliária API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enums
class TipoImovel(str, Enum):
    CASA = "casa"
    APARTAMENTO = "apartamento"
    TERRENO = "terreno"
    COMERCIAL = "comercial"
    CHACARA = "chacara"

class StatusImovel(str, Enum):
    DISPONIVEL = "disponivel"
    VENDIDO = "vendido"
    ALUGADO = "alugado"

# Models
class Imovel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    titulo: str
    descricao: str
    preco: float
    area: float
    quartos: int
    banheiros: int
    vagas: int = 0
    tipo: TipoImovel
    endereco: str
    cidade: str
    estado: str
    cep: str
    imagens: List[str] = []
    status: StatusImovel = StatusImovel.DISPONIVEL
    destaque: bool = False
    data_criacao: datetime = Field(default_factory=datetime.utcnow)

class ImovelCreate(BaseModel):
    titulo: str
    descricao: str
    preco: float
    area: float
    quartos: int
    banheiros: int
    vagas: int = 0
    tipo: TipoImovel
    endereco: str
    cidade: str
    estado: str
    cep: str
    imagens: List[str] = []
    destaque: bool = False

class ImovelUpdate(BaseModel):
    titulo: Optional[str] = None
    descricao: Optional[str] = None
    preco: Optional[float] = None
    area: Optional[float] = None
    quartos: Optional[int] = None
    banheiros: Optional[int] = None
    vagas: Optional[int] = None
    tipo: Optional[TipoImovel] = None
    endereco: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None
    cep: Optional[str] = None
    imagens: Optional[List[str]] = None
    status: Optional[StatusImovel] = None
    destaque: Optional[bool] = None

class Contato(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    email: str
    telefone: str
    mensagem: str
    imovel_id: Optional[str] = None
    data_contato: datetime = Field(default_factory=datetime.utcnow)

class ContatoCreate(BaseModel):
    nome: str
    email: str
    telefone: str
    mensagem: str
    imovel_id: Optional[str] = None

# Routes
@api_router.get("/")
async def root():
    return {"message": "API Sistema Imobiliária"}

# Imóveis Routes
@api_router.get("/imoveis", response_model=List[Imovel])
async def get_imoveis(
    tipo: Optional[TipoImovel] = None,
    cidade: Optional[str] = None,
    preco_min: Optional[float] = None,
    preco_max: Optional[float] = None,
    quartos_min: Optional[int] = None,
    status: Optional[StatusImovel] = None,
    limit: int = Query(20, le=100),
    skip: int = Query(0, ge=0)
):
    """Lista imóveis com filtros opcionais"""
    filters = {}
    
    if tipo:
        filters["tipo"] = tipo
    if cidade:
        filters["cidade"] = {"$regex": cidade, "$options": "i"}
    if status:
        filters["status"] = status
    else:
        filters["status"] = StatusImovel.DISPONIVEL
    
    if preco_min is not None or preco_max is not None:
        filters["preco"] = {}
        if preco_min is not None:
            filters["preco"]["$gte"] = preco_min
        if preco_max is not None:
            filters["preco"]["$lte"] = preco_max
    
    if quartos_min is not None:
        filters["quartos"] = {"$gte": quartos_min}
    
    imoveis = await db.imoveis.find(filters).sort("data_criacao", -1).skip(skip).limit(limit).to_list(limit)
    return [Imovel(**imovel) for imovel in imoveis]

@api_router.get("/imoveis/destaques", response_model=List[Imovel])
async def get_imoveis_destaques():
    """Lista imóveis em destaque"""
    imoveis = await db.imoveis.find({
        "destaque": True, 
        "status": StatusImovel.DISPONIVEL
    }).sort("data_criacao", -1).limit(6).to_list(6)
    return [Imovel(**imovel) for imovel in imoveis]

@api_router.get("/imoveis/{imovel_id}", response_model=Imovel)
async def get_imovel(imovel_id: str):
    """Busca um imóvel específico"""
    imovel = await db.imoveis.find_one({"id": imovel_id})
    if not imovel:
        raise HTTPException(status_code=404, detail="Imóvel não encontrado")
    return Imovel(**imovel)

@api_router.post("/imoveis", response_model=Imovel)
async def create_imovel(imovel_data: ImovelCreate):
    """Cria um novo imóvel"""
    imovel = Imovel(**imovel_data.dict())
    await db.imoveis.insert_one(imovel.dict())
    return imovel

@api_router.put("/imoveis/{imovel_id}", response_model=Imovel)
async def update_imovel(imovel_id: str, imovel_data: ImovelUpdate):
    """Atualiza um imóvel"""
    update_data = {k: v for k, v in imovel_data.dict().items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="Nenhum dado para atualizar")
    
    result = await db.imoveis.update_one(
        {"id": imovel_id}, 
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Imóvel não encontrado")
    
    updated_imovel = await db.imoveis.find_one({"id": imovel_id})
    return Imovel(**updated_imovel)

@api_router.delete("/imoveis/{imovel_id}")
async def delete_imovel(imovel_id: str):
    """Remove um imóvel"""
    result = await db.imoveis.delete_one({"id": imovel_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Imóvel não encontrado")
    return {"message": "Imóvel removido com sucesso"}

# Contatos Routes
@api_router.post("/contatos", response_model=Contato)
async def create_contato(contato_data: ContatoCreate):
    """Cria um novo contato/lead"""
    contato = Contato(**contato_data.dict())
    await db.contatos.insert_one(contato.dict())
    return contato

@api_router.get("/contatos", response_model=List[Contato])
async def get_contatos(
    limit: int = Query(50, le=100),
    skip: int = Query(0, ge=0)
):
    """Lista contatos/leads"""
    contatos = await db.contatos.find().sort("data_contato", -1).skip(skip).limit(limit).to_list(limit)
    return [Contato(**contato) for contato in contatos]

# Estatísticas
@api_router.get("/stats")
async def get_stats():
    """Estatísticas gerais"""
    total_imoveis = await db.imoveis.count_documents({})
    disponiveis = await db.imoveis.count_documents({"status": StatusImovel.DISPONIVEL})
    vendidos = await db.imoveis.count_documents({"status": StatusImovel.VENDIDO})
    total_contatos = await db.contatos.count_documents({})
    
    return {
        "total_imoveis": total_imoveis,
        "disponiveis": disponiveis,
        "vendidos": vendidos,
        "total_contatos": total_contatos
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Seed data for testing
@app.on_event("startup")
async def create_sample_data():
    """Cria dados de exemplo se não existirem"""
    count = await db.imoveis.count_documents({})
    if count == 0:
        sample_imoveis = [
            {
                "id": str(uuid.uuid4()),
                "titulo": "Casa Moderna com Piscina",
                "descricao": "Belíssima casa moderna com 3 quartos, piscina e área gourmet. Localizada em bairro nobre.",
                "preco": 850000.0,
                "area": 200.0,
                "quartos": 3,
                "banheiros": 2,
                "vagas": 2,
                "tipo": "casa",
                "endereco": "Rua das Flores, 123",
                "cidade": "São Paulo",
                "estado": "SP",
                "cep": "01234-567",
                "imagens": [
                    "https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800",
                    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800"
                ],
                "status": "disponivel",
                "destaque": True,
                "data_criacao": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "titulo": "Apartamento Centro",
                "descricao": "Apartamento completo no centro da cidade, próximo ao metrô e comércio.",
                "preco": 450000.0,
                "area": 80.0,
                "quartos": 2,
                "banheiros": 1,
                "vagas": 1,
                "tipo": "apartamento",
                "endereco": "Av. Central, 456",
                "cidade": "São Paulo",
                "estado": "SP",
                "cep": "01234-890",
                "imagens": [
                    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800"
                ],
                "status": "disponivel",
                "destaque": True,
                "data_criacao": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "titulo": "Terreno Comercial",
                "descricao": "Excelente terreno para construção comercial em área de grande movimento.",
                "preco": 300000.0,
                "area": 500.0,
                "quartos": 0,
                "banheiros": 0,
                "vagas": 0,
                "tipo": "terreno",
                "endereco": "Rua Comercial, 789",
                "cidade": "Rio de Janeiro",
                "estado": "RJ",
                "cep": "20000-123",
                "imagens": [
                    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800"
                ],
                "status": "disponivel",
                "destaque": False,
                "data_criacao": datetime.utcnow()
            }
        ]
        
        await db.imoveis.insert_many(sample_imoveis)
        logger.info("Dados de exemplo criados com sucesso")
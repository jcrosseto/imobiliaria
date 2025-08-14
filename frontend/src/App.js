import React, { useState, useEffect } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Utility function to format price
const formatarPreco = (preco) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(preco);
};

// Header Component
const Header = () => {
  return (
    <header className="bg-blue-900 text-white shadow-lg">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold">
            🏠 ImobiPro
          </Link>
          <nav className="hidden md:flex space-x-6">
            <Link to="/" className="hover:text-blue-200 transition">Home</Link>
            <Link to="/imoveis" className="hover:text-blue-200 transition">Imóveis</Link>
            <Link to="/admin" className="hover:text-blue-200 transition">Admin</Link>
          </nav>
        </div>
      </div>
    </header>
  );
};

// Card de Imóvel Component
const ImovelCard = ({ imovel, showDetails = true }) => {
  const navigate = useNavigate();
  
  const handleClick = () => {
    navigate(`/imovel/${imovel.id}`);
  };

  return (
    <div 
      className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
      onClick={handleClick}
    >
      <div className="relative">
        <img 
          src={imovel.imagens[0] || "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400"} 
          alt={imovel.titulo}
          className="w-full h-48 object-cover"
          onError={(e) => {
            e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400";
          }}
        />
        {imovel.destaque && (
          <span className="absolute top-2 left-2 bg-yellow-500 text-white px-2 py-1 rounded text-sm font-bold">
            DESTAQUE
          </span>
        )}
        <span className="absolute top-2 right-2 bg-blue-900 text-white px-2 py-1 rounded text-sm capitalize">
          {imovel.tipo}
        </span>
      </div>
      
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-2 line-clamp-2">{imovel.titulo}</h3>
        <p className="text-2xl font-bold text-blue-900 mb-2">
          {formatarPreco(imovel.preco)}
        </p>
        
        <div className="text-gray-600 mb-3">
          <p className="text-sm">📍 {imovel.cidade}, {imovel.estado}</p>
          <p className="text-sm">📏 {imovel.area}m²</p>
        </div>
        
        <div className="flex justify-between text-sm text-gray-700">
          <span>🛏️ {imovel.quartos} quartos</span>
          <span>🚿 {imovel.banheiros} banheiros</span>
          <span>🚗 {imovel.vagas} vagas</span>
        </div>
        
        {showDetails && (
          <button className="w-full mt-3 bg-blue-900 text-white py-2 rounded hover:bg-blue-800 transition">
            Ver Detalhes
          </button>
        )}
      </div>
    </div>
  );
};

// Filtros Component
const FiltrosBusca = ({ filtros, setFiltros, onBuscar }) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-6">
      <h3 className="text-lg font-semibold mb-4">Filtrar Imóveis</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Tipo</label>
          <select 
            className="w-full border rounded px-3 py-2"
            value={filtros.tipo || ''}
            onChange={(e) => setFiltros({...filtros, tipo: e.target.value})}
          >
            <option value="">Todos</option>
            <option value="casa">Casa</option>
            <option value="apartamento">Apartamento</option>
            <option value="terreno">Terreno</option>
            <option value="comercial">Comercial</option>
            <option value="chacara">Chácara</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Cidade</label>
          <input 
            type="text" 
            className="w-full border rounded px-3 py-2"
            placeholder="Ex: São Paulo"
            value={filtros.cidade || ''}
            onChange={(e) => setFiltros({...filtros, cidade: e.target.value})}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Preço Mínimo</label>
          <input 
            type="number" 
            className="w-full border rounded px-3 py-2"
            placeholder="R$ 0"
            value={filtros.preco_min || ''}
            onChange={(e) => setFiltros({...filtros, preco_min: e.target.value})}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Preço Máximo</label>
          <input 
            type="number" 
            className="w-full border rounded px-3 py-2"
            placeholder="R$ 999999"
            value={filtros.preco_max || ''}
            onChange={(e) => setFiltros({...filtros, preco_max: e.target.value})}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Quartos Mínimo</label>
          <select 
            className="w-full border rounded px-3 py-2"
            value={filtros.quartos_min || ''}
            onChange={(e) => setFiltros({...filtros, quartos_min: e.target.value})}
          >
            <option value="">Qualquer</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
        </div>
      </div>
      
      <div className="mt-4 text-center">
        <button 
          onClick={onBuscar}
          className="bg-blue-900 text-white px-8 py-2 rounded hover:bg-blue-800 transition"
        >
          Buscar Imóveis
        </button>
      </div>
    </div>
  );
};

// Home Page
const Home = () => {
  const [destaques, setDestaques] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDestaques = async () => {
      try {
        const response = await axios.get(`${API}/imoveis/destaques`);
        setDestaques(response.data);
      } catch (error) {
        console.error('Erro ao carregar destaques:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDestaques();
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-900 to-blue-700 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Encontre seu Imóvel dos Sonhos
          </h1>
          <p className="text-xl mb-8">
            Oferecemos os melhores imóveis com localização privilegiada
          </p>
          <Link 
            to="/imoveis" 
            className="bg-yellow-500 text-blue-900 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-yellow-400 transition"
          >
            Ver Todos os Imóveis
          </Link>
        </div>
      </section>

      {/* Destaques */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Imóveis em Destaque</h2>
          
          {loading ? (
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900"></div>
              <p className="mt-2">Carregando...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {destaques.map((imovel) => (
                <ImovelCard key={imovel.id} imovel={imovel} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-blue-900 text-white text-center">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-4">Pronto para encontrar seu novo lar?</h2>
          <p className="text-xl mb-8">Entre em contato conosco e realize seu sonho!</p>
          <Link 
            to="/imoveis" 
            className="bg-yellow-500 text-blue-900 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-yellow-400 transition"
          >
            Explorar Imóveis
          </Link>
        </div>
      </section>
    </div>
  );
};

// Catálogo de Imóveis
const CatalogoImoveis = () => {
  const [imoveis, setImoveis] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filtros, setFiltros] = useState({});

  const buscarImoveis = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      
      Object.keys(filtros).forEach(key => {
        if (filtros[key]) {
          params.append(key, filtros[key]);
        }
      });

      const response = await axios.get(`${API}/imoveis?${params.toString()}`);
      setImoveis(response.data);
    } catch (error) {
      console.error('Erro ao buscar imóveis:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    buscarImoveis();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Catálogo de Imóveis</h1>
      
      <FiltrosBusca 
        filtros={filtros} 
        setFiltros={setFiltros} 
        onBuscar={buscarImoveis} 
      />
      
      {loading ? (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900"></div>
          <p className="mt-2">Buscando imóveis...</p>
        </div>
      ) : (
        <>
          <p className="text-gray-600 mb-6">
            {imoveis.length} imóvel{imoveis.length !== 1 ? 'is' : ''} encontrado{imoveis.length !== 1 ? 's' : ''}
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {imoveis.map((imovel) => (
              <ImovelCard key={imovel.id} imovel={imovel} />
            ))}
          </div>
          
          {imoveis.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">
                Nenhum imóvel encontrado com os filtros selecionados.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// Detalhes do Imóvel
const DetalhesImovel = () => {
  const { id } = useParams();
  const [imovel, setImovel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showContactForm, setShowContactForm] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    mensagem: ''
  });

  useEffect(() => {
    const fetchImovel = async () => {
      try {
        const response = await axios.get(`${API}/imoveis/${id}`);
        setImovel(response.data);
      } catch (error) {
        console.error('Erro ao carregar imóvel:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchImovel();
  }, [id]);

  const enviarContato = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/contatos`, {
        ...formData,
        imovel_id: id
      });
      alert('Contato enviado com sucesso! Entraremos em contato em breve.');
      setShowContactForm(false);
      setFormData({ nome: '', email: '', telefone: '', mensagem: '' });
    } catch (error) {
      console.error('Erro ao enviar contato:', error);
      alert('Erro ao enviar contato. Tente novamente.');
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900"></div>
        <p className="mt-2">Carregando...</p>
      </div>
    );
  }

  if (!imovel) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p className="text-gray-500 text-lg">Imóvel não encontrado.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Galeria de Imagens */}
        <div>
          <div className="mb-4">
            <img 
              src={imovel.imagens[0] || "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800"} 
              alt={imovel.titulo}
              className="w-full h-96 object-cover rounded-lg"
              onError={(e) => {
                e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800";
              }}
            />
          </div>
          
          {imovel.imagens.length > 1 && (
            <div className="grid grid-cols-3 gap-2">
              {imovel.imagens.slice(1, 4).map((img, index) => (
                <img 
                  key={index}
                  src={img} 
                  alt={`${imovel.titulo} ${index + 2}`}
                  className="w-full h-24 object-cover rounded"
                  onError={(e) => {
                    e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=200";
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Informações */}
        <div>
          <div className="mb-6">
            <h1 className="text-3xl font-bold mb-2">{imovel.titulo}</h1>
            <p className="text-4xl font-bold text-blue-900 mb-4">
              {formatarPreco(imovel.preco)}
            </p>
            
            <div className="flex items-center space-x-4 text-gray-600 mb-4">
              <span className="capitalize bg-blue-100 text-blue-900 px-3 py-1 rounded">
                {imovel.tipo}
              </span>
              {imovel.destaque && (
                <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded">
                  DESTAQUE
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-50 p-4 rounded">
              <span className="text-gray-600">Área</span>
              <p className="text-xl font-semibold">{imovel.area}m²</p>
            </div>
            <div className="bg-gray-50 p-4 rounded">
              <span className="text-gray-600">Quartos</span>
              <p className="text-xl font-semibold">{imovel.quartos}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded">
              <span className="text-gray-600">Banheiros</span>
              <p className="text-xl font-semibold">{imovel.banheiros}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded">
              <span className="text-gray-600">Vagas</span>
              <p className="text-xl font-semibold">{imovel.vagas}</p>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">Localização</h3>
            <p className="text-gray-700">
              {imovel.endereco}<br />
              {imovel.cidade}, {imovel.estado}<br />
              CEP: {imovel.cep}
            </p>
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">Descrição</h3>
            <p className="text-gray-700">{imovel.descricao}</p>
          </div>

          <button 
            onClick={() => setShowContactForm(true)}
            className="w-full bg-blue-900 text-white py-3 rounded-lg font-semibold hover:bg-blue-800 transition"
          >
            Tenho Interesse
          </button>
        </div>
      </div>

      {/* Modal de Contato */}
      {showContactForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Entre em Contato</h3>
            <form onSubmit={enviarContato}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Nome</label>
                <input 
                  type="text" 
                  required
                  className="w-full border rounded px-3 py-2"
                  value={formData.nome}
                  onChange={(e) => setFormData({...formData, nome: e.target.value})}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Email</label>
                <input 
                  type="email" 
                  required
                  className="w-full border rounded px-3 py-2"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Telefone</label>
                <input 
                  type="tel" 
                  required
                  className="w-full border rounded px-3 py-2"
                  value={formData.telefone}
                  onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Mensagem</label>
                <textarea 
                  rows="3"
                  className="w-full border rounded px-3 py-2"
                  placeholder="Gostaria de mais informações sobre este imóvel..."
                  value={formData.mensagem}
                  onChange={(e) => setFormData({...formData, mensagem: e.target.value})}
                ></textarea>
              </div>
              <div className="flex space-x-3">
                <button 
                  type="button"
                  onClick={() => setShowContactForm(false)}
                  className="flex-1 border border-gray-300 py-2 rounded hover:bg-gray-50 transition"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-900 text-white py-2 rounded hover:bg-blue-800 transition"
                >
                  Enviar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Admin Page (Básico)
const Admin = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get(`${API}/stats`);
        setStats(response.data);
      } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Painel Administrativo</h1>
      
      {loading ? (
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900"></div>
          <p className="mt-2">Carregando...</p>
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-600">Total Imóveis</h3>
            <p className="text-3xl font-bold text-blue-900">{stats.total_imoveis}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-600">Disponíveis</h3>
            <p className="text-3xl font-bold text-green-600">{stats.disponiveis}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-600">Vendidos</h3>
            <p className="text-3xl font-bold text-red-600">{stats.vendidos}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-600">Total Contatos</h3>
            <p className="text-3xl font-bold text-purple-600">{stats.total_contatos}</p>
          </div>
        </div>
      ) : (
        <p className="text-gray-500">Erro ao carregar estatísticas.</p>
      )}
    </div>
  );
};

// Footer Component
const Footer = () => {
  return (
    <footer className="bg-gray-800 text-white py-8">
      <div className="container mx-auto px-4 text-center">
        <p>&copy; 2024 ImobiPro. Todos os direitos reservados.</p>
        <p className="text-gray-400 mt-2">Sistema de Imobiliária Completo</p>
      </div>
    </footer>
  );
};

// Main App Component
function App() {
  return (
    <div className="App min-h-screen bg-gray-50">
      <BrowserRouter>
        <Header />
        <main className="min-h-screen">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/imoveis" element={<CatalogoImoveis />} />
            <Route path="/imovel/:id" element={<DetalhesImovel />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>
        <Footer />
      </BrowserRouter>
    </div>
  );
}

export default App;
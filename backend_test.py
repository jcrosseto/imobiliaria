import requests
import sys
import json
from datetime import datetime

class ImobiliariaAPITester:
    def __init__(self, base_url="https://falo-portugues-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.sample_imovel_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                        if response_data and len(response_data) > 0:
                            print(f"   First item keys: {list(response_data[0].keys())}")
                    else:
                        print(f"   Response keys: {list(response_data.keys()) if isinstance(response_data, dict) else 'Not a dict'}")
                except:
                    print(f"   Response: {response.text[:100]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")

            return success, response.json() if response.text and response.status_code < 500 else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_get_all_imoveis(self):
        """Test GET /api/imoveis - List all properties"""
        success, response = self.run_test("Get All Properties", "GET", "imoveis", 200)
        if success and response:
            # Store first property ID for later tests
            if len(response) > 0:
                self.sample_imovel_id = response[0].get('id')
                print(f"   Stored sample property ID: {self.sample_imovel_id}")
        return success, response

    def test_get_imoveis_destaques(self):
        """Test GET /api/imoveis/destaques - Featured properties"""
        return self.run_test("Get Featured Properties", "GET", "imoveis/destaques", 200)

    def test_get_imovel_by_id(self):
        """Test GET /api/imoveis/{id} - Get specific property"""
        if not self.sample_imovel_id:
            print("❌ Skipping - No sample property ID available")
            return False, {}
        
        return self.run_test(
            f"Get Property by ID", 
            "GET", 
            f"imoveis/{self.sample_imovel_id}", 
            200
        )

    def test_get_imoveis_with_filters(self):
        """Test GET /api/imoveis with filters"""
        # Test city filter
        success1, _ = self.run_test(
            "Filter by City", 
            "GET", 
            "imoveis", 
            200, 
            params={"cidade": "São Paulo"}
        )
        
        # Test type filter
        success2, _ = self.run_test(
            "Filter by Type", 
            "GET", 
            "imoveis", 
            200, 
            params={"tipo": "casa"}
        )
        
        # Test price range filter
        success3, _ = self.run_test(
            "Filter by Price Range", 
            "GET", 
            "imoveis", 
            200, 
            params={"preco_min": "100000", "preco_max": "500000"}
        )
        
        # Test rooms filter
        success4, _ = self.run_test(
            "Filter by Rooms", 
            "GET", 
            "imoveis", 
            200, 
            params={"quartos_min": "2"}
        )
        
        return success1 and success2 and success3 and success4

    def test_create_contato(self):
        """Test POST /api/contatos - Create contact/lead"""
        contact_data = {
            "nome": "João Silva",
            "email": "joao.silva@email.com",
            "telefone": "(11) 99999-9999",
            "mensagem": "Gostaria de mais informações sobre os imóveis disponíveis.",
            "imovel_id": self.sample_imovel_id
        }
        
        return self.run_test(
            "Create Contact", 
            "POST", 
            "contatos", 
            200, 
            data=contact_data
        )

    def test_get_stats(self):
        """Test GET /api/stats - Get statistics"""
        success, response = self.run_test("Get Statistics", "GET", "stats", 200)
        
        if success and response:
            expected_keys = ['total_imoveis', 'disponiveis', 'vendidos', 'total_contatos']
            missing_keys = [key for key in expected_keys if key not in response]
            if missing_keys:
                print(f"   ⚠️  Missing expected keys: {missing_keys}")
            else:
                print(f"   📊 Stats: {response}")
        
        return success, response

    def test_create_imovel(self):
        """Test POST /api/imoveis - Create new property"""
        imovel_data = {
            "titulo": "Test Property",
            "descricao": "Property created for testing purposes",
            "preco": 250000.0,
            "area": 100.0,
            "quartos": 2,
            "banheiros": 1,
            "vagas": 1,
            "tipo": "apartamento",
            "endereco": "Test Street, 123",
            "cidade": "Test City",
            "estado": "TS",
            "cep": "12345-678",
            "imagens": ["https://example.com/test.jpg"],
            "destaque": False
        }
        
        return self.run_test(
            "Create Property", 
            "POST", 
            "imoveis", 
            200, 
            data=imovel_data
        )

def main():
    print("🏠 Starting Imobiliária API Tests")
    print("=" * 50)
    
    # Setup
    tester = ImobiliariaAPITester()
    
    # Run all tests
    print("\n📋 Running Backend API Tests...")
    
    # Basic API tests
    tester.test_root_endpoint()
    tester.test_get_all_imoveis()
    tester.test_get_imoveis_destaques()
    tester.test_get_imovel_by_id()
    
    # Filter tests
    tester.test_get_imoveis_with_filters()
    
    # Contact/Lead test
    tester.test_create_contato()
    
    # Statistics test
    tester.test_get_stats()
    
    # Create property test
    tester.test_create_imovel()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! Backend API is working correctly.")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed. Check the issues above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())
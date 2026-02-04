#!/usr/bin/env python3
"""
Green Corridor System - Environment Checker
Verifies that all prerequisites are properly configured
"""

import sys
import os
from pathlib import Path

def check_python_version():
    """Check if Python version is 3.8 or higher"""
    print("\n[CHECK] Python Version")
    version = sys.version_info
    if version.major >= 3 and version.minor >= 8:
        print(f"   ✅ Python {version.major}.{version.minor}.{version.micro} (OK)")
        return True
    else:
        print(f"   ❌ Python {version.major}.{version.minor}.{version.micro} (Need 3.8+)")
        return False


def check_packages():
    """Check if required packages are installed"""
    print("\n[CHECK] Required Packages")
    
    required_packages = {
        'fastapi': 'FastAPI',
        'uvicorn': 'Uvicorn',
        'supabase': 'Supabase Client',
        'fastapi_mqtt': 'FastAPI-MQTT',
        'pydantic': 'Pydantic'
    }
    
    all_installed = True
    
    for package, name in required_packages.items():
        try:
            __import__(package)
            print(f"   ✅ {name}")
        except ImportError:
            print(f"   ❌ {name} (NOT INSTALLED)")
            all_installed = False
    
    if not all_installed:
        print("\n   Run: pip install -r requirements.txt")
    
    return all_installed


def check_env_file():
    """Check if .env file exists and has required variables"""
    print("\n[CHECK] Environment Configuration")
    
    env_path = Path('.env')
    
    if not env_path.exists():
        print("   ❌ .env file not found")
        print("   Run: copy .env.template .env")
        print("   Then fill in your Supabase credentials")
        return False
    
    print("   ✅ .env file exists")
    
    # Check for required variables
    required_vars = ['SUPABASE_URL', 'SUPABASE_KEY']
    env_content = env_path.read_text()
    
    missing_vars = []
    for var in required_vars:
        if f"{var}=" in env_content:
            # Check if value is set (not placeholder)
            for line in env_content.split('\n'):
                if line.startswith(f"{var}="):
                    value = line.split('=', 1)[1].strip()
                    if value and not value.startswith('YOUR_') and not value.startswith('your-'):
                        print(f"   ✅ {var} configured")
                    else:
                        print(f"   ⚠️  {var} needs configuration")
                        missing_vars.append(var)
                    break
        else:
            print(f"   ❌ {var} not found")
            missing_vars.append(var)
    
    if missing_vars:
        print(f"\n   Please configure: {', '.join(missing_vars)}")
        return False
    
    return True


def check_database_schema():
    """Check if database schema file exists"""
    print("\n[CHECK] Database Schema")
    
    schema_path = Path('../database/init.sql')
    
    if schema_path.exists():
        print("   ✅ init.sql found")
        
        # Check if profiles table is defined
        content = schema_path.read_text()
        if 'CREATE TABLE profiles' in content:
            print("   ✅ profiles table defined")
            return True
        else:
            print("   ⚠️  profiles table not found in schema")
            return False
    else:
        print("   ❌ init.sql not found")
        return False


def check_esp32_code():
    """Check if ESP32 code exists"""
    print("\n[CHECK] ESP32 Hardware Code")
    
    esp32_path = Path('../esp32/green_corridor.ino')
    
    if esp32_path.exists():
        print("   ✅ green_corridor.ino found")
        
        # Check for WiFi configuration placeholders
        content = esp32_path.read_text()
        if 'YOUR_WIFI_SSID' in content:
            print("   ⚠️  WiFi credentials need configuration")
            print("      Update ssid and password in the .ino file")
        else:
            print("   ✅ WiFi credentials configured")
        
        return True
    else:
        print("   ❌ green_corridor.ino not found")
        return False


def check_frontend():
    """Check if frontend files exist"""
    print("\n[CHECK] Frontend Files")
    
    login_path = Path('../app/login/page.tsx')
    
    if login_path.exists():
        print("   ✅ Login/Register page found")
        
        # Check if registration form is present
        content = login_path.read_text()
        if 'vehicle_id' in content.lower() and 'vehicle_type' in content.lower():
            print("   ✅ Registration form with vehicle details")
            return True
        else:
            print("   ⚠️  Vehicle fields might be missing")
            return False
    else:
        print("   ❌ Login page not found")
        return False


def main():
    """Run all checks"""
    print("=" * 60)
    print("  GREEN CORRIDOR SYSTEM - ENVIRONMENT CHECKER")
    print("=" * 60)
    
    checks = {
        'Python Version': check_python_version(),
        'Required Packages': check_packages(),
        'Environment File': check_env_file(),
        'Database Schema': check_database_schema(),
        'ESP32 Code': check_esp32_code(),
        'Frontend Files': check_frontend()
    }
    
    print("\n" + "=" * 60)
    print("  SUMMARY")
    print("=" * 60)
    
    passed = sum(checks.values())
    total = len(checks)
    
    for name, status in checks.items():
        icon = "✅" if status else "❌"
        print(f"   {icon} {name}")
    
    print("\n" + "=" * 60)
    print(f"  {passed}/{total} checks passed")
    print("=" * 60)
    
    if passed == total:
        print("\n✅ All checks passed! Your system is ready.")
        print("\nNext steps:")
        print("   1. Ensure Supabase database has profiles table")
        print("   2. Upload code to ESP32")
        print("   3. Start backend: python main.py")
        print("   4. Start frontend: npm run dev")
        print("   5. Run tests: python test_green_corridor.py")
    else:
        print(f"\n⚠️  {total - passed} issue(s) found. Please fix them before proceeding.")
        print("\nRefer to:")
        print("   - GREEN_CORRIDOR_SETUP.md (detailed guide)")
        print("   - QUICK_START_GREEN_CORRIDOR.md (quick setup)")
    
    print("\n" + "=" * 60 + "\n")
    
    return passed == total


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)

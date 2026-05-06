import subprocess
import sys
import os

# Change to backend directory
backend_dir = "C:\\Users\\owerp\\Documents\\МТУСИ\\дисциплины\\2025\\fullstack\\medfamily\\backend"
os.chdir(backend_dir)

print("Running tests...")
print(f"Current directory: {os.getcwd()}")

try:
    # Test if pytest is available and run tests
    result = subprocess.run([
        sys.executable, '-m', 'pytest', 'tests/', '-v', '--tb=short'
    ], capture_output=True, text=True, timeout=60)
    
    print("Return code:", result.returncode)
    print("STDOUT:")
    print(result.stdout)
    if result.stderr:
        print("STDERR:")
        print(result.stderr)
        
    if result.returncode == 0:
        print("\n✅ ALL TESTS PASSED!")
    else:
        print("\n❌ SOME TESTS FAILED!")
        
except Exception as e:
    print(f"Error running tests: {e}")
    print("This might be due to the Cyrillic path issues in PowerShell")
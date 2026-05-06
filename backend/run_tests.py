#!/usr/bin/env python3
"""Simple test runner for MedFamily backend tests"""

import sys
import os
import subprocess

def run_tests():
    """Run all backend tests"""
    try:
        # Get the current directory (where run_tests.py is located)
        current_dir = os.path.dirname(os.path.abspath(__file__))
        print(f"Current directory: {current_dir}")
        
        # Change to the current directory (backend directory)
        os.chdir(current_dir)
        print("Running tests...")
        
        # Run pytest on all test files
        result = subprocess.run([sys.executable, '-m', 'pytest', 'tests/', '-v'], 
                              capture_output=True, text=True, timeout=30)
        
        print("Return code:", result.returncode)
        print("STDOUT:")
        print(result.stdout)
        if result.stderr:
            print("STDERR:")
            print(result.stderr)
            
        return result.returncode == 0
        
    except Exception as e:
        print(f"Error running tests: {e}")
        return False

if __name__ == "__main__":
    success = run_tests()
    if success:
        print("All tests passed!")
    else:
        print("Some tests failed!")
        sys.exit(1)
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.utils.helpers import compile_all_contracts, print_header, print_success, print_error

def main():
    print_header("Compiling All Smart Contracts")
    
    try:
        results = compile_all_contracts()
        
        print_success("\nCompilation Summary:")
        for contract_name, result in results.items():
            if result:
                print_success(f"  ✓ {contract_name}")
            else:
                print_error(f"  ✗ {contract_name}")
        
        print_success("\nAll contracts compiled successfully!")
        return True
        
    except Exception as e:
        print_error(f"\nCompilation failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)


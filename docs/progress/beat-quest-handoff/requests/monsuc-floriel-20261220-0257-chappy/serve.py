# Local fixture server. Keep the project user data and service workers out of the test.
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os
from pathlib import Path
os.chdir(Path(os.environ.get('MONHERO_WEBROOT','www')).resolve(strict=True))
ThreadingHTTPServer(('127.0.0.1',18581),SimpleHTTPRequestHandler).serve_forever()

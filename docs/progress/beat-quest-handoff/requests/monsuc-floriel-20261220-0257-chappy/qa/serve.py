from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os
root=Path(os.environ['MONHERO_WEBROOT']).resolve()
assert (root/'index.html').exists()
os.chdir(root)
class S(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
ThreadingHTTPServer(('127.0.0.1',18581),S).serve_forever()

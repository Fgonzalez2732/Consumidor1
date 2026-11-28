#!/bin/bash
cd "$(dirname "$0")"
mkdir -p assets/img/fotos
curl -L -s -o "assets/img/fotos/farmacia.jpg" "https://images.unsplash.com/photo-1642055514517-7b52288890ec?auto=format&fit=crop&w=1600&q=80" && echo "  OK farmacia.jpg"
curl -L -s -o "assets/img/fotos/consulta.jpg" "https://images.unsplash.com/photo-1758691461935-202e2ef6b69f?auto=format&fit=crop&w=1600&q=80" && echo "  OK consulta.jpg"
curl -L -s -o "assets/img/fotos/teleconsulta.jpg" "https://images.unsplash.com/photo-1758691463620-188ca7c1a04f?auto=format&fit=crop&w=1600&q=80" && echo "  OK teleconsulta.jpg"
curl -L -s -o "assets/img/fotos/farmaceutico.jpg" "https://images.unsplash.com/photo-1580281657529-557a6abb6387?auto=format&fit=crop&w=1600&q=80" && echo "  OK farmaceutico.jpg"
curl -L -s -o "assets/img/fotos/medicamentos.jpg" "https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&w=1600&q=80" && echo "  OK medicamentos.jpg"
echo "Listo."

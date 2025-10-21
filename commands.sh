# from the solution root
git init
git add .
git commit -m "Initial commit - spin wheel"
# create a GitHub repo (via website or use gh CLI)
# if using gh CLI:
# gh repo create freydomizer-web --public --source=. --push
# or if you created a repo on github.com:
git remote add origin https://github.com/<youruser>/<repo>.git
git branch -M main
git push -u origin main
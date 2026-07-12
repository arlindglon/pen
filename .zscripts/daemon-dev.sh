#!/bin/bash
# Double-fork daemon to survive parent shell exit
cd /home/z/my-project
export HOME=/home/z/my-project
exec >> /home/z/my-project/dev.log 2>&1
# First fork
node node_modules/.bin/next dev -p 3000 &
# Child exits immediately, grandchild (next) reparented to PID 1
exit 0

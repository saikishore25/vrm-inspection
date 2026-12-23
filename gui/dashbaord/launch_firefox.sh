#/bin/bash
sleep 7  # Give Firefox some time to start
firefox http://localhost:3000 &
xdotool search --onlyvisible --class "Firefox" windowactivate key F11

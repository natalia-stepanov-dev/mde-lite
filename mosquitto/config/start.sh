#!/bin/sh
# Writes the password file from Compose secrets and starts Mosquitto.
# Runs as root. Mosquitto then runs as the user mosquitto.
set -eu
umask 077

auth=/mosquitto/auth
mkdir -p "$auth"
# A restart keeps the container files: start clean
rm -f "$auth"/*
# The user mosquitto may pass, but not list the folder
chmod 711 "$auth"

for secret in /run/secrets/mqtt_*_password; do
  user=${secret#/run/secrets/mqtt_}
  user=${user%_password}
  password=$(cat "$secret")
  echo "$user:$password" >> "$auth/passwd"
  # For mosquitto_sub -o: the password stays out of the command line
  printf '%s\n' "-u $user" "-P $password" > "$auth/$user.opts"
done

mosquitto_passwd -U "$auth/passwd"
cp /mosquitto/config/acl "$auth/acl"
chown mosquitto:mosquitto "$auth/passwd" "$auth/acl"

exec mosquitto -c /mosquitto/config/mosquitto.conf

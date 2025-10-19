#!/usr/bin/env fish

# Deployment script for BookNumerique to VPS (Fish shell version)
# This script copies all project files to the VPS using SSH config

# Configuration
set VPS_HOST "main"  # SSH config alias
set REMOTE_DIR "~/home/www/fast4peronne/"
set LOCAL_DIR (dirname (status --current-filename))

echo (set_color yellow)"Starting deployment to VPS..."(set_color normal)

# Check if SSH config exists
if not test -f ~/.ssh/config
    echo (set_color red)"Error: SSH config file not found at ~/.ssh/config"(set_color normal)
    exit 1
end

# Check if the host exists in SSH config
if not grep -q "Host $VPS_HOST" ~/.ssh/config
    echo (set_color red)"Error: Host '$VPS_HOST' not found in SSH config"(set_color normal)
    exit 1
end

# Test SSH connection
echo (set_color yellow)"Testing SSH connection..."(set_color normal)
if not ssh -o ConnectTimeout=10 -o BatchMode=yes "$VPS_HOST" exit 2>/dev/null
    echo (set_color red)"Error: Cannot connect to $VPS_HOST"(set_color normal)
    echo "Please check your SSH configuration and VPS connectivity"
    exit 1
end

echo (set_color green)"SSH connection successful!"(set_color normal)

# Create remote directory if it doesn't exist
echo (set_color yellow)"Ensuring remote directory exists..."(set_color normal)
ssh "$VPS_HOST" "mkdir -p $REMOTE_DIR"

if test $status -ne 0
    echo (set_color red)"Error: Failed to create remote directory"(set_color normal)
    exit 1
end

# Copy files to VPS
echo (set_color yellow)"Copying files to VPS..."(set_color normal)

# List of files to copy
set FILES app.js index.html styles.css

# Copy each file
for file in $FILES
    if test -f "$LOCAL_DIR/$file"
        echo "Copying $file..."
        scp "$LOCAL_DIR/$file" "$VPS_HOST:$REMOTE_DIR"
        if test $status -eq 0
            echo (set_color green)"✓ $file copied successfully"(set_color normal)
        else
            echo (set_color red)"✗ Failed to copy $file"(set_color normal)
            exit 1
        end
    else
        echo (set_color yellow)"⚠ Warning: $file not found locally"(set_color normal)
    end
end

# Verify deployment
echo (set_color yellow)"Verifying deployment..."(set_color normal)
ssh "$VPS_HOST" "ls -la $REMOTE_DIR"

echo (set_color green)"Deployment completed successfully!"(set_color normal)
echo (set_color green)"Files are now available at: $VPS_HOST:$REMOTE_DIR"(set_color normal)

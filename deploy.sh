#!/bin/bash

# Deployment script for BookNumerique to VPS
# This script copies all project files to the VPS using SSH config

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
VPS_HOST="main"  # SSH config alias
REMOTE_DIR="~/home/www/fast4peronne/"
LOCAL_DIR="$(dirname "$0")"

echo -e "${YELLOW}Starting deployment to VPS...${NC}"

# Check if SSH config exists
if [ ! -f ~/.ssh/config ]; then
    echo -e "${RED}Error: SSH config file not found at ~/.ssh/config${NC}"
    exit 1
fi

# Check if the host exists in SSH config
if ! grep -q "Host $VPS_HOST" ~/.ssh/config; then
    echo -e "${RED}Error: Host '$VPS_HOST' not found in SSH config${NC}"
    exit 1
fi

# Test SSH connection
echo -e "${YELLOW}Testing SSH connection...${NC}"
if ! ssh -o ConnectTimeout=10 -o BatchMode=yes "$VPS_HOST" exit 2>/dev/null; then
    echo -e "${RED}Error: Cannot connect to $VPS_HOST${NC}"
    echo "Please check your SSH configuration and VPS connectivity"
    exit 1
fi

echo -e "${GREEN}SSH connection successful!${NC}"

# Create remote directory if it doesn't exist
echo -e "${YELLOW}Ensuring remote directory exists...${NC}"
ssh "$VPS_HOST" "mkdir -p $REMOTE_DIR"

if [ $? -ne 0 ]; then
    echo -e "${RED}Error: Failed to create remote directory${NC}"
    exit 1
fi

# Copy files to VPS
echo -e "${YELLOW}Copying files to VPS...${NC}"

# List of files to copy
FILES=(
    "app.js"
    "index.html"
    "styles.css"
)

# Copy each file
for file in "${FILES[@]}"; do
    if [ -f "$LOCAL_DIR/$file" ]; then
        echo "Copying $file..."
        scp "$LOCAL_DIR/$file" "$VPS_HOST:$REMOTE_DIR"
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✓ $file copied successfully${NC}"
        else
            echo -e "${RED}✗ Failed to copy $file${NC}"
            exit 1
        fi
    else
        echo -e "${YELLOW}⚠ Warning: $file not found locally${NC}"
    fi
done

# Verify deployment
echo -e "${YELLOW}Verifying deployment...${NC}"
ssh "$VPS_HOST" "ls -la $REMOTE_DIR"

echo -e "${GREEN}Deployment completed successfully!${NC}"
echo -e "${GREEN}Files are now available at: $VPS_HOST:$REMOTE_DIR${NC}"

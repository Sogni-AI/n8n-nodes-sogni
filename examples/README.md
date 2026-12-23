# Sogni AI n8n Workflow Examples

This directory contains example workflows demonstrating various use cases for the Sogni AI n8n node.

## 📋 Available Examples

### 1. Basic Image Generation
**File**: `1-basic-image-generation.json`

A simple workflow that generates a single image with Sogni AI.

**Features:**
- Manual trigger
- Single image generation
- Basic parameters (prompt, negative prompt, steps, guidance)
- Uses Spark tokens

**Use Case**: Quick image generation for testing or one-off creations

---

### 2. Batch Image Generation
**File**: `2-batch-image-generation.json`

Generate multiple images from a list of prompts in a single workflow run.

**Features:**
- Multiple prompts in an array
- Split into individual items
- Generate image for each prompt
- Aggregate results
- Random seed for variety

**Use Case**: Creating multiple variations, batch processing, content creation

---

### 3. Dynamic Model Selection
**File**: `3-dynamic-model-selection.json`

Automatically select the best available model based on worker count.

**Features:**
- Fetch all available models
- Sort by worker count
- Select model with most workers
- Use recommended settings
- Generate with optimal configuration

**Use Case**: Ensuring fastest generation times, automatic optimization

---

### 4. Scheduled Daily Images
**File**: `4-scheduled-daily-images.json`

Generate an image automatically every day at 9 AM.

**Features:**
- Schedule trigger (cron)
- Token balance check
- Conditional execution
- Random prompt selection
- Formatted output

**Use Case**: Daily inspiration, automated content creation, social media posting

---

### 5. Video Generation
**File**: `5-video-generation.json`

Generate AI videos with customizable parameters.

**Features:**
- Video model selection
- Configurable frames and FPS
- Multiple output formats (MP4, WebM, GIF)
- Resolution control
- Automatic video download

**Use Case**: Animation creation, social media content, video effects

---

### 6. Image Edit with Qwen
**File**: `6-image-edit-qwen.json`

Edit existing images using Sogni's Qwen AI model to modify backgrounds, subjects, or add elements.

**Features:**
- Read local image file as context
- Qwen Image Edit model for intelligent edits
- Configurable negative prompts
- Guidance scale control
- Automatic image download

**Use Case**: Background replacement, image retouching, creative edits

---

### 7. Emotional Slothi - Telegram Price Bot
**File**: `7-emotional-slothi-telegram.json`

Post AI-edited images to Telegram with dynamic text and emotional expressions based on real-time cryptocurrency price data.

**Features:**
- Fetches live SOGNI token price from CoinMarketCap
- Qwen Image Edit to update text on reference image
- Dynamic emotional expressions based on 24h price change
- Scheduled hourly execution
- Telegram integration for automatic posting

**Emotion Mapping:**
- ≥3%: Ecstatic (jumping with joy)
- ≥2%: Extremely Happy
- ≥1%: Very Happy
- \>0%: Slightly Happy
- \>-1%: Slightly Unhappy
- \>-3%: Very Unhappy
- ≤-3%: Crying

**Use Case**: Crypto price bots, social media automation, dynamic content creation

---

### 8. LTX-2 Video-to-Video ControlNet
**File**: `8-ltx2-video-to-video-controlnet.json`

Run an LTX-2 v2v workflow using a source video and video ControlNet.

**Features:**
- Reads local reference video from disk
- Uses `ltx2-19b-fp8_v2v_distilled`
- LTX-2 video ControlNet (`canny`, `pose`, `depth`, `detailer`)
- Workflow controls (trim end frame, keyframe strengths)
- Automatic MP4 download

**Use Case**: Motion transfer, structure-guided video restyling, video enhancement pipelines

---

### 9. WAN Animate-Replace with SAM2
**File**: `9-wan-animate-replace-sam2.json`

Run a WAN animate-replace workflow using a reference image, source video, and SAM2 coordinates.

**Features:**
- Dual binary inputs (`referenceImage`, `referenceVideo`)
- WAN animate-replace model preset
- SAM2 coordinate input for subject targeting
- Workflow controls (video start, keyframe strengths, trim end frame)
- Automatic MP4 download

**Use Case**: Subject replacement, character swaps, guided identity transfer in motion clips

---

### 10. LTX-2 Text-to-Video
**File**: `10-ltx2-text-to-video.json`

Minimal LTX-2 text-to-video workflow with only prompt + core video settings.

**Features:**
- Manual trigger + single Sogni node
- Uses `ltx2-19b-fp8_t2v`
- LTX-safe frame count preset (`8n+1`)
- Fast network + MP4 download

**Use Case**: Quick LTX t2v experiments, baseline prompt iteration, smoke tests

---

### 11. LTX 2.3 Dynamic Text-to-Video
**File**: `11-ltx23-dynamic-text-to-video.json`

Find an available `ltx23-*` model dynamically, then run text-to-video with safe LTX defaults.

**Features:**
- Fetches all available models first
- Filters for `ltx23-*` / `ltx2.3-*`
- Chooses the model with the highest worker count
- Uses an LTX-safe frame count preset (`8n+1`)
- Avoids hardcoding a single LTX 2.3 preset

**Use Case**: Adapting to changing LTX 2.3 presets, quick validation of latest LTX 2.3 availability

---

### 12. Sogni LLM Person Poem Page
**File**: `12-sogni-llm-artist-poem-email.json`

Generate a short rhyming witty poem about a named person with a Sogni LLM model and show it on the completion page.

**Features:**
- Form trigger that asks for a person's name
- Fetches all available Sogni LLM models first
- Chooses the chat model with the highest worker count
- Generates a concise poem with system + user prompts using the submitted person's name
- Returns the poem on n8n's built-in completion page after the form submission completes

**Use Case**: AI writing automations, interactive lightweight creative content workflows

**Sharing**: once the workflow is active, everyone who has the form link can use it, and each run uses your Sogni balance. Set **Authentication** in the form trigger if it is only for you.

---

### 13. Sogni LLM Describe Uploaded Image
**File**: `13-sogni-llm-describe-uploaded-image.json`

Drag an image into an n8n form and have Sogni LLM describe it on n8n's built-in completion page.

**Features:**
- Form trigger with file upload field
- Reads the uploaded binary directly from the active form item
- Validates supported image MIME types and recommended upload size before inference
- Uses the documented `qwen3.5-35b-a3b-gguf-q4km` vision model path
- Converts the uploaded image into a multimodal `image_url` request
- Includes `duck.jpg` in this folder as a quick test image
- Returns the description in the browser after submission

**Use Case**: Vision demos, image captioning flows, lightweight upload-and-describe experiences

**Sharing**: once the workflow is active, everyone who has the form link can use it, and each run uses your Sogni balance. Set **Authentication** in the form trigger if it is only for you.

---

### 14. Sogni Audio: MiniMax Music 3 Music Generation *(new in 1.7.0)*
**File**: `14-audio-music-generation.json`

Generate a song of up to 60 seconds from a text prompt (optionally with lyrics) using the new Audio resource and the default MiniMax Music 3 model.

**Features:**
- New `Audio → Generate` operation
- Audio model picker (auto-filtered to audio-capable models; MiniMax Music 3 is the default, ACE-Step is available for quick drafts)
- Tempo and key written into the prompt; a section-tag skeleton keeps an instrumental from ending early
- Auto-downloads each track as a binary property (`audio`, `audio_1`, …)

**Use Case**: Soundtrack generation, jingles, podcast intros, batch music production

---

### 15. Sogni Creative Workflow: Run Saved Template + Wait *(new in 1.7.0)*
**File**: `15-creative-workflow-template-run.json`

Kick off a hosted multi-step Sogni Creative Workflow from a saved template, then wait (following its event stream) until terminal status.

**Features:**
- New `Creative Workflow → Start` operation
- Template mode with structured `Inputs JSON`
- `Wait Until Terminal` toggle with a configurable timeout
- Output exposes `waited` / `timedOut` so you can branch on long runs

**Use Case**: Storyboard → keyframes → video pipelines, agent-driven creative jobs, automated marketing assets

---

### 16. Sogni LLM: Hosted Creative Tools Agent *(new in 1.7.0)*
**File**: `16-llm-sogni-hosted-tools-agent.json`

Give a Sogni LLM model access to Sogni's hosted creative tool manifest with a single toggle — no Tools JSON required.

**Features:**
- `Enable Sogni Hosted Tools` toggle on `LLM → Generate`
- Hosted tools such as `generate_image`, `generate_video`, `generate_music`, `edit_image`, and `animate_photo` are injected from the SDK manifest
- Optional Tools JSON overrides hosted entries by name
- Surfaces `toolCalls` so downstream nodes can dispatch to the actual creative ops

**Use Case**: Agent loops, creative planning flows, and workflows that route model tool calls to Sogni media operations

---

## 🚀 How to Use These Examples

### Method 1: Import via n8n UI

1. Open your n8n instance
2. Click on **Workflows** in the sidebar
3. Click **Import from File**
4. Select one of the JSON files from this directory
5. Configure your Sogni AI credentials
6. Click **Execute Workflow** to test

### Method 2: Import via CLI

```bash
# Copy example to n8n workflows directory
cp examples/1-basic-image-generation.json ~/.n8n/workflows/

# Restart n8n
n8n restart
```

### Method 3: Copy-Paste

1. Open the JSON file in a text editor
2. Copy the entire contents
3. In n8n, click **Import from URL or String**
4. Paste the JSON
5. Click **Import**

---

## ⚙️ Configuration Required

Before running these workflows, you need to:

### 1. Set Up Sogni AI Credentials

1. In n8n, go to **Credentials**
2. Click **Add Credential**
3. Search for "Sogni AI"
4. Enter your credentials:
   - **Username**: Your Sogni account username
   - **Password**: Your Sogni account password
   - **App ID**: (Optional) Auto-generated if not provided

### 2. Adjust Parameters

Each workflow can be customized by modifying:

- **Model ID**: Choose from 377+ available models
- **Prompts**: Change the text prompts
- **Steps**: Adjust quality (more steps = better quality, slower)
- **Guidance**: Control adherence to prompt (higher = more strict)
- **Network**: Choose `fast` (SOGNI tokens) or `relaxed` (Spark tokens)
- **Token Type**: Choose `sogni` or `spark`

---

## 💡 Tips and Best Practices

### Choosing the Right Network

- **Fast Network**: 
  - Uses SOGNI tokens
  - Faster generation (seconds to minutes)
  - Higher cost
  - Best for: Time-sensitive applications

- **Relaxed Network**:
  - Uses Spark tokens
  - Slower generation (minutes to hours)
  - Lower cost
  - Best for: Batch processing, scheduled jobs

### Token Management

Always check your token balance before generating images:

```javascript
// In a Code node
const balance = $input.first().json;
if (balance.spark < 100) {
  throw new Error('Insufficient Spark tokens');
}
```

### Error Handling

Enable "Continue on Fail" in node settings to handle errors gracefully:

1. Click on the Sogni node
2. Go to **Settings** tab
3. Enable **Continue on Fail**
4. Add an IF node to check for errors

### Rate Limiting

Add delays between requests to avoid rate limiting:

```javascript
// In a Code node
await new Promise(resolve => setTimeout(resolve, 5000)); // 5 second delay
return $input.all();
```

---

## 🎨 Advanced Use Cases

### Combining with Other Nodes

#### Send Generated Images to Discord

```
Sogni Generate → HTTP Request (Discord Webhook) → Done
```

#### Save Images to Google Drive

```
Sogni Generate → Google Drive (Upload File) → Done
```

#### Post to Social Media

```
Sogni Generate → Twitter/Instagram API → Done
```

#### Create Image Variations

```
Loop → Sogni Generate (different seeds) → Aggregate → Done
```

---

## 📊 Example Output

When a workflow completes, you'll receive:

```json
{
  "projectId": "ABC123...",
  "modelId": "flux1-schnell-fp8",
  "prompt": "A beautiful sunset...",
  "imageUrls": [
    "https://<signed-storage-url>"
  ],
  "completed": true,
  "jobs": [
    {
      "id": "JOB123...",
      "status": "completed"
    }
  ]
}
```

---

## 🐛 Troubleshooting

### "Insufficient funds" Error

**Solution**: Add more Spark or SOGNI tokens to your account

### "Model not found" Error

**Solution**: Use the "Get All Models" operation to see available models

### "Rate limit exceeded" Error

**Solution**: Add delays between requests or use the relaxed network

### Workflow Times Out

**Solution**: 
- Use the relaxed network for slower but more reliable generation
- Increase n8n's execution timeout in settings
- Split large batches into smaller chunks

---

## 📚 Additional Resources

- [Sogni AI Documentation](https://sdk-docs.sogni.ai/)
- [n8n Documentation](https://docs.n8n.io/)
- [Sogni Intelligence Client](https://www.npmjs.com/package/@sogni-ai/sogni-intelligence-client)
- [Integration Guide](../../INTEGRATION_GUIDE.md)

---

## 🤝 Contributing

Have a cool workflow example? Submit a pull request!

1. Create your workflow in n8n
2. Export as JSON
3. Add to this directory with a descriptive name
4. Update this README with a description
5. Submit PR

---

## 📝 License

These examples are provided as-is under the MIT License. Feel free to modify and use them in your projects.

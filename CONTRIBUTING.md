# Contributing to Postman CI Automation

Thanks for your interest in contributing! Here's how you can help.

## How to Contribute

### Reporting Issues

- Use GitHub Issues to report bugs or suggest features
- Include steps to reproduce for bugs
- Include your Newman and Node.js versions

### Adding New Collections

1. Fork the repo and create a feature branch
2. Add your collection JSON to the appropriate folder (`collections/rest/` or `collections/graphql/`)
3. Update `.github/workflows/api-tests.yml` to include your collection
4. Test locally with `newman run` before submitting
5. Open a pull request with a clear description

### Code Style

- Use descriptive test names that explain what's being tested
- Include both success and error test cases
- Validate response structure, not just status codes
- Keep collections focused — one concern per collection

### Pull Request Process

1. Ensure your collections run successfully with Newman
2. Update the README if you've added new features
3. Keep PRs focused — one feature or fix per PR

## Development Setup

```bash
git clone https://github.com/YOUR_USERNAME/postman-ci-automation.git
cd postman-ci-automation
npm install
npm run test:all
```

## Questions?

Open an issue and we'll help you out.

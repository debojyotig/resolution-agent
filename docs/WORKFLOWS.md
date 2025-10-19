# Resolution Agent - IT/DevOps Workflows

**Version:** 1.0
**Last Updated:** 2025-10-19
**Status:** Design Phase

## Table of Contents

1. [Overview](#overview)
2. [Workflow Structure](#workflow-structure)
3. [Service Down Investigation](#service-down-investigation)
4. [API Performance Degradation](#api-performance-degradation)
5. [Authentication Failure Diagnosis](#authentication-failure-diagnosis)
6. [Data Error Investigation](#data-error-investigation)
7. [Custom Workflow Development](#custom-workflow-development)

---

## Overview

This document defines the **IT/DevOps incident response workflows** for the Resolution Agent. Each workflow is a structured sequence of steps designed to investigate, diagnose, and resolve specific types of incidents.

### Workflow Design Principles

1. **Systematic Investigation**: Follow a logical sequence of diagnostic steps
2. **Pattern Learning**: Learn from successful resolutions for future incidents
3. **Human Oversight**: Require approval for destructive or high-risk actions
4. **Contextual Reasoning**: Use LLM to analyze context and make decisions
5. **Tool Integration**: Leverage MCP tools for API interactions and pattern search

---

## Workflow Structure

### YAML Workflow Schema

```yaml
name: string                 # Workflow name
description: string          # Human-readable description
version: string             # Semantic version (e.g., "1.0.0")

initial_state:              # Initial workflow state (optional)
  key: value

steps:                      # Sequential workflow steps
  - name: string            # Unique step identifier
    type: reasoning | tool_call | approval | condition
    description: string     # What this step does

    # For reasoning steps
    llm_prompt?: string     # System prompt for LLM

    # For tool_call steps
    tool?: string           # MCP tool name
    parameters?: object     # Tool parameters (can use ${variable} syntax)
    approval_required?: boolean  # Default: false

    # For condition steps
    condition?: string      # JavaScript expression
    branches:               # Conditional branches
      true: string         # Next step if true
      false: string        # Next step if false

    # Flow control
    next_step?: string | object  # Next step or conditional routing
```

### Step Types

1. **reasoning**: LLM analyzes data and makes decisions
2. **tool_call**: Invoke MCP tool to interact with APIs
3. **approval**: Wait for human approval before proceeding
4. **condition**: Branch based on state evaluation

---

## Service Down Investigation

**Use Case**: Service is completely unreachable or returning 5xx errors.

**Workflow File**: `workflows/service-down.yaml`

```yaml
name: Service Down Investigation
description: Systematically investigate why a service is unreachable and suggest resolution
version: 1.0.0

initial_state:
  status: investigating

steps:
  # Step 1: Classify the incident
  - name: classify_incident
    type: reasoning
    description: Classify the incident type and severity
    llm_prompt: |
      You are an incident response expert. Analyze the user's incident description.

      Classify the incident into one of these categories:
      - service_down: Service is completely unreachable
      - performance_degradation: Service is slow or timing out
      - auth_failure: Authentication or authorization errors
      - data_error: Incorrect or missing data

      Also determine severity:
      - low: Minor impact, few users affected
      - medium: Moderate impact, some users affected
      - high: Significant impact, many users affected
      - critical: Service completely unavailable, all users affected

      Return JSON only:
      {
        "type": "service_down",
        "severity": "critical",
        "confidence": 0.95,
        "reasoning": "Explanation of classification"
      }

  # Step 2: Extract service information
  - name: extract_service_info
    type: reasoning
    description: Extract service name, URL, and relevant metadata
    llm_prompt: |
      Extract the following information from the incident description:
      - service_name: Name of the affected service
      - service_url: Base URL or API endpoint
      - affected_endpoints: Specific endpoints mentioned (if any)
      - error_messages: Any error messages mentioned

      Return JSON only.

  # Step 3: Check service health
  - name: check_service_health
    type: tool_call
    tool: call_rest_api
    description: Attempt to call the service health check endpoint
    approval_required: false
    parameters:
      service: ${incident.service_name}
      method: GET
      path: /health
      timeout: 5000

  # Step 4: Analyze health check response
  - name: analyze_health_response
    type: reasoning
    description: Analyze the health check response or error
    llm_prompt: |
      Analyze the health check response (or error) from the service.

      Response/Error: ${investigation.apiCalls[-1].result}

      Determine:
      1. Is the service reachable? (yes/no)
      2. If reachable, is it healthy? (yes/no/degraded)
      3. What is the likely root cause?
         - network_issue: Cannot reach service at all
         - server_error: Service returns 5xx errors
         - timeout: Service is too slow
         - dependency_failure: Service's dependencies are down

      4. What should we investigate next?

      Return JSON:
      {
        "reachable": boolean,
        "healthy": "yes" | "no" | "degraded",
        "root_cause_hypothesis": string,
        "next_steps": [string]
      }

  # Step 5: Conditional routing based on reachability
  - name: route_based_on_reachability
    type: condition
    condition: ${investigation.analysis.reachable == false}
    branches:
      true: investigate_network
      false: investigate_service_error

  # Step 6a: Investigate network issues
  - name: investigate_network
    type: reasoning
    description: Investigate network-level issues
    llm_prompt: |
      The service is completely unreachable. This suggests:
      1. DNS resolution failure
      2. Network connectivity issue
      3. Service not running
      4. Firewall blocking requests

      Suggest diagnostic actions to narrow down the issue.

  # Step 6b: Investigate service errors
  - name: investigate_service_error
    type: tool_call
    tool: call_rest_api
    description: Call a known working endpoint to get more error details
    approval_required: false
    parameters:
      service: ${incident.service_name}
      method: GET
      path: ${incident.affected_endpoints[0] || '/'}

  # Step 7: Search for similar past incidents
  - name: search_similar_incidents
    type: tool_call
    tool: search_learned_patterns
    description: Search for similar incidents that were resolved successfully
    approval_required: false
    parameters:
      query: ${incident.type} ${incident.service_name}
      service: ${incident.service_name}
      apiType: rest
      limit: 5

  # Step 8: Analyze similar patterns
  - name: analyze_patterns
    type: reasoning
    description: Analyze similar incidents and extract common resolution steps
    llm_prompt: |
      Here are similar incidents that were resolved successfully:

      ${JSON.stringify(investigation.apiCalls[-1].result.patterns, null, 2)}

      Based on these patterns and our current investigation:
      1. What is the most likely root cause?
      2. What resolution steps were successful in the past?
      3. Are these steps applicable to our current incident?

      Return JSON:
      {
        "likely_root_cause": string,
        "suggested_resolutions": [
          {
            "action": string,
            "description": string,
            "risk": "low" | "medium" | "high",
            "success_rate": number
          }
        ]
      }

  # Step 9: Present suggested actions
  - name: suggest_actions
    type: reasoning
    description: Formulate actionable resolution steps
    llm_prompt: |
      Based on all investigation so far, suggest specific actions to resolve the incident.

      For each action:
      - Clearly describe what will be done
      - Explain why this action should help
      - Assess the risk (low/medium/high)
      - Indicate if approval is required

      Return JSON:
      {
        "actions": [
          {
            "id": string,
            "type": "restart" | "scale" | "rollback" | "configure" | "investigate",
            "description": string,
            "reasoning": string,
            "risk": "low" | "medium" | "high",
            "approval_required": boolean,
            "tool": string,
            "parameters": object
          }
        ],
        "summary": string
      }

  # Step 10: Wait for approval on high-risk actions
  - name: await_approval
    type: approval
    description: Present suggested actions to user for approval

  # Step 11: Execute approved actions
  - name: execute_approved_actions
    type: tool_call
    tool: call_rest_api
    description: Execute the approved resolution actions
    approval_required: true
    parameters: ${actions.approved[0].parameters}
    condition: ${actions.approved.length > 0}

  # Step 12: Verify resolution
  - name: verify_resolution
    type: tool_call
    tool: call_rest_api
    description: Verify that the service is now healthy
    approval_required: false
    parameters:
      service: ${incident.service_name}
      method: GET
      path: /health

  # Step 13: Analyze verification result
  - name: analyze_verification
    type: reasoning
    description: Confirm if incident is resolved
    llm_prompt: |
      Check the verification result:

      ${JSON.stringify(investigation.apiCalls[-1].result, null, 2)}

      Is the service now healthy? If yes, the incident is resolved.
      If no, suggest next steps.

      Return JSON:
      {
        "resolved": boolean,
        "confidence": number,
        "message": string,
        "next_steps": [string]
      }

  # Step 14: Save successful resolution as pattern
  - name: save_resolution_pattern
    type: tool_call
    tool: save_api_pattern
    description: Save the successful resolution for future reference
    approval_required: false
    condition: ${investigation.verification.resolved == true}
    parameters:
      name: "Service Down Resolution - ${incident.service_name}"
      service: ${incident.service_name}
      apiType: rest
      pattern:
        method: ${actions.executed[0].parameters.method}
        path: ${actions.executed[0].parameters.path}
        queryParams: ${actions.executed[0].parameters.queryParams}
        body: ${actions.executed[0].parameters.body}
      tags:
        - service_down
        - ${incident.service_name}
        - resolved
      metadata:
        root_cause: ${investigation.analysis.root_cause_hypothesis}
        resolution_action: ${actions.executed[0].type}
        resolution_time: ${Date.now() - incident.startTime}

  # Step 15: Generate incident report
  - name: generate_report
    type: reasoning
    description: Create a summary report of the incident and resolution
    llm_prompt: |
      Generate a concise incident report summarizing:

      1. **Incident Summary**
         - Type: ${incident.type}
         - Severity: ${incident.severity}
         - Service: ${incident.service_name}
         - Duration: ${Date.now() - incident.startTime}ms

      2. **Investigation**
         - What was checked
         - What was found

      3. **Root Cause**
         - Most likely cause

      4. **Resolution**
         - Actions taken
         - Current status

      5. **Lessons Learned**
         - What can be done to prevent this in the future

      Return markdown formatted report.
```

### Flow Diagram

```
Start
  ↓
Classify Incident
  ↓
Extract Service Info
  ↓
Check Service Health
  ↓
Analyze Response
  ↓
  ├─ [Unreachable] → Investigate Network
  └─ [Reachable]   → Investigate Service Error
  ↓
Search Similar Incidents
  ↓
Analyze Patterns
  ↓
Suggest Actions
  ↓
Await Approval ⏸
  ↓
Execute Actions
  ↓
Verify Resolution
  ↓
  ├─ [Resolved]     → Save Pattern → Generate Report → End
  └─ [Not Resolved] → Suggest Next Steps → End
```

---

## API Performance Degradation

**Use Case**: Service is reachable but responding slowly or timing out.

**Workflow File**: `workflows/api-performance.yaml`

```yaml
name: API Performance Degradation
description: Diagnose and resolve API performance issues
version: 1.0.0

steps:
  # Step 1: Classify performance issue
  - name: classify_performance_issue
    type: reasoning
    description: Determine type of performance degradation
    llm_prompt: |
      Classify the performance issue:
      - slow_response: API responds but takes longer than expected
      - intermittent_timeout: API times out occasionally
      - consistent_timeout: API always times out
      - high_latency: Consistently high response times

      Return JSON with type and severity.

  # Step 2: Measure current performance
  - name: measure_current_performance
    type: tool_call
    tool: call_rest_api
    description: Make a test API call and measure response time
    approval_required: false
    parameters:
      service: ${incident.service_name}
      method: GET
      path: ${incident.affected_endpoints[0]}
      timeout: 30000

  # Step 3: Analyze response time
  - name: analyze_response_time
    type: reasoning
    description: Compare current performance to baseline
    llm_prompt: |
      Response time: ${investigation.apiCalls[-1].duration}ms

      Baseline (expected): 200-500ms
      Slow: 500-2000ms
      Very slow: 2000-5000ms
      Timing out: >5000ms

      Analyze:
      1. How far from baseline?
      2. Is this a database issue, network issue, or code issue?
      3. What should we check next?

      Return JSON with analysis.

  # Step 4: Check for similar patterns
  - name: search_performance_patterns
    type: tool_call
    tool: search_learned_patterns
    description: Find similar performance issues
    approval_required: false
    parameters:
      query: performance ${incident.service_name}
      tags: ['performance', 'slow']
      limit: 5

  # Step 5: Suggest diagnostic actions
  - name: suggest_diagnostics
    type: reasoning
    description: Suggest specific diagnostic API calls
    llm_prompt: |
      Based on the performance analysis, suggest:
      1. Which endpoints to test (slow query? heavy computation?)
      2. What parameters to vary (pagination? filtering?)
      3. What metrics to check (database query time? external API calls?)

      Return list of diagnostic API calls to make.

  # Step 6: Execute diagnostics
  - name: execute_diagnostics
    type: tool_call
    tool: call_rest_api
    description: Execute diagnostic API calls
    approval_required: false
    parameters: ${investigation.suggested_diagnostics[0]}

  # Step 7: Analyze diagnostic results
  - name: analyze_diagnostics
    type: reasoning
    description: Identify performance bottleneck
    llm_prompt: |
      Based on diagnostic results, identify:
      - Is it a database query issue? (slow queries)
      - Is it an external API dependency? (3rd party timeout)
      - Is it a resource constraint? (CPU/memory)
      - Is it a scaling issue? (too many requests)

      Suggest resolution actions with risk assessment.

  # Step 8: Suggest resolution
  - name: suggest_resolution
    type: reasoning
    description: Suggest performance optimization actions
    llm_prompt: |
      Suggest actions:
      - add_caching: Add caching layer
      - optimize_query: Optimize database queries
      - scale_up: Increase instance size
      - scale_out: Add more instances
      - rate_limit: Add rate limiting

      Return JSON with suggested actions and risk levels.

  # Step 9: Await approval
  - name: await_approval
    type: approval
    description: Wait for approval to implement performance fixes

  # Step 10: Execute resolution
  - name: execute_resolution
    type: tool_call
    tool: call_rest_api
    description: Execute approved performance fix
    approval_required: true
    parameters: ${actions.approved[0].parameters}

  # Step 11: Verify improvement
  - name: verify_improvement
    type: tool_call
    tool: call_rest_api
    description: Verify performance has improved
    approval_required: false
    parameters:
      service: ${incident.service_name}
      method: GET
      path: ${incident.affected_endpoints[0]}

  # Step 12: Measure improvement
  - name: measure_improvement
    type: reasoning
    description: Calculate performance improvement
    llm_prompt: |
      Before: ${investigation.baseline_response_time}ms
      After: ${investigation.apiCalls[-1].duration}ms

      Calculate:
      - Improvement percentage
      - Is it now within acceptable range?
      - Should we try additional optimizations?

      Return JSON with improvement analysis.

  # Step 13: Save pattern if successful
  - name: save_performance_pattern
    type: tool_call
    tool: save_api_pattern
    description: Save successful performance fix
    approval_required: false
    condition: ${investigation.improvement.resolved == true}
    parameters:
      name: "Performance Fix - ${incident.service_name}"
      service: ${incident.service_name}
      apiType: rest
      pattern: ${actions.executed[0].parameters}
      tags:
        - performance
        - ${incident.service_name}
        - optimized
      metadata:
        bottleneck: ${investigation.bottleneck}
        improvement_percentage: ${investigation.improvement.percentage}
```

---

## Authentication Failure Diagnosis

**Use Case**: API returns 401 Unauthorized or 403 Forbidden errors.

**Workflow File**: `workflows/auth-failure.yaml`

```yaml
name: Authentication Failure Diagnosis
description: Diagnose and resolve authentication and authorization issues
version: 1.0.0

steps:
  # Step 1: Classify auth issue
  - name: classify_auth_issue
    type: reasoning
    description: Determine if it's authentication (401) or authorization (403)
    llm_prompt: |
      Classify the authentication/authorization issue:

      401 Unauthorized:
      - missing_credentials: No API key/token provided
      - invalid_credentials: API key/token is invalid
      - expired_credentials: Token has expired

      403 Forbidden:
      - insufficient_permissions: Valid auth but lacks permissions
      - rate_limited: Too many requests
      - ip_blocked: IP address is blocked

      Analyze the incident and return classification.

  # Step 2: Extract auth information
  - name: extract_auth_info
    type: reasoning
    description: Extract authentication details from incident
    llm_prompt: |
      Extract:
      - auth_method: API key, Bearer token, OAuth, Basic Auth
      - credentials_location: Header, query param, body
      - error_message: Exact error from API
      - affected_endpoints: Which endpoints fail

      Return JSON.

  # Step 3: Test with credentials
  - name: test_with_auth
    type: tool_call
    tool: call_rest_api
    description: Test API call with provided credentials
    approval_required: false
    parameters:
      service: ${incident.service_name}
      method: GET
      path: ${incident.affected_endpoints[0]}
      headers:
        Authorization: ${incident.auth_header}

  # Step 4: Analyze auth response
  - name: analyze_auth_response
    type: reasoning
    description: Determine if credentials are valid
    llm_prompt: |
      Response: ${investigation.apiCalls[-1].result}

      Determine:
      1. Are credentials valid? (check status code)
      2. If 401: credentials issue
      3. If 403: permissions issue
      4. If 200: credentials work, might be endpoint-specific

      Suggest next diagnostic steps.

  # Step 5: Check token expiration (if JWT)
  - name: check_token_expiration
    type: reasoning
    description: If JWT token, check if expired
    llm_prompt: |
      If the token is a JWT (starts with "eyJ"), decode it and check:
      - exp: Expiration timestamp
      - iat: Issued at timestamp
      - nbf: Not before timestamp

      Is the token expired? Return JSON.

  # Step 6: Test different endpoints
  - name: test_different_endpoints
    type: tool_call
    tool: call_rest_api
    description: Test if issue is endpoint-specific
    approval_required: false
    parameters:
      service: ${incident.service_name}
      method: GET
      path: /health  # Public endpoint
      headers:
        Authorization: ${incident.auth_header}

  # Step 7: Search for similar auth issues
  - name: search_auth_patterns
    type: tool_call
    tool: search_learned_patterns
    description: Find similar authentication issues
    approval_required: false
    parameters:
      query: auth ${incident.service_name}
      tags: ['auth', 'credentials']
      limit: 5

  # Step 8: Suggest resolution
  - name: suggest_auth_resolution
    type: reasoning
    description: Suggest how to fix authentication
    llm_prompt: |
      Based on analysis, suggest:

      For 401 Unauthorized:
      - refresh_token: Get new token
      - check_credentials: Verify API key is correct
      - check_format: Ensure correct header format

      For 403 Forbidden:
      - request_permissions: Request additional permissions
      - check_rate_limit: Wait for rate limit reset
      - contact_admin: Contact API admin for access

      Return JSON with actionable steps.

  # Step 9: Present resolution steps
  - name: present_resolution
    type: approval
    description: Present resolution steps for user action

  # Step 10: Save auth pattern
  - name: save_auth_pattern
    type: tool_call
    tool: save_api_pattern
    description: Save successful auth resolution
    approval_required: false
    condition: ${investigation.resolved == true}
    parameters:
      name: "Auth Fix - ${incident.service_name}"
      service: ${incident.service_name}
      apiType: rest
      pattern:
        headers:
          Authorization: ${incident.corrected_auth_header}
      tags:
        - auth
        - ${incident.service_name}
        - resolved
```

---

## Data Error Investigation

**Use Case**: API returns data that is incorrect, missing, or malformed.

**Workflow File**: `workflows/data-error.yaml`

```yaml
name: Data Error Investigation
description: Investigate and diagnose data quality issues
version: 1.0.0

steps:
  # Step 1: Classify data error
  - name: classify_data_error
    type: reasoning
    description: Classify the type of data error
    llm_prompt: |
      Classify data error:
      - missing_data: Expected fields are null or absent
      - incorrect_data: Data values are wrong
      - malformed_data: Data format is invalid
      - stale_data: Data is outdated

      Return JSON classification.

  # Step 2: Make API call to reproduce
  - name: reproduce_data_error
    type: tool_call
    tool: call_rest_api
    description: Make API call to reproduce the data error
    approval_required: false
    parameters:
      service: ${incident.service_name}
      method: ${incident.method}
      path: ${incident.path}
      queryParams: ${incident.queryParams}

  # Step 3: Analyze response structure
  - name: analyze_response_structure
    type: tool_call
    tool: analyze_rest_response
    description: Analyze the response structure
    approval_required: false
    parameters:
      service: ${incident.service_name}
      response: ${investigation.apiCalls[-1].result}
      endpoint: ${incident.path}

  # Step 4: Compare with expected schema
  - name: compare_with_schema
    type: reasoning
    description: Compare response with expected schema
    llm_prompt: |
      Expected schema: ${incident.expected_schema}
      Actual response: ${investigation.apiCalls[-1].result}

      Identify:
      1. Missing fields
      2. Incorrect types
      3. Invalid values
      4. Schema violations

      Return JSON with detailed comparison.

  # Step 5: Search for correct API usage
  - name: search_correct_usage
    type: tool_call
    tool: search_learned_patterns
    description: Find correct API usage examples
    approval_required: false
    parameters:
      query: ${incident.service_name} ${incident.path}
      service: ${incident.service_name}
      limit: 10

  # Step 6: Analyze correct patterns
  - name: analyze_correct_patterns
    type: reasoning
    description: Compare with successful API calls
    llm_prompt: |
      Successful patterns: ${investigation.apiCalls[-1].result.patterns}
      Current request: ${incident.parameters}

      What's different?
      - Different query parameters?
      - Different headers?
      - Different request body?

      Suggest corrections.

  # Step 7: Test with corrected parameters
  - name: test_corrected_request
    type: tool_call
    tool: call_rest_api
    description: Test API call with corrected parameters
    approval_required: false
    parameters: ${investigation.corrected_parameters}

  # Step 8: Verify data correctness
  - name: verify_data_correctness
    type: reasoning
    description: Verify if data is now correct
    llm_prompt: |
      New response: ${investigation.apiCalls[-1].result}
      Expected schema: ${incident.expected_schema}

      Is the data now correct? Return JSON with verification.

  # Step 9: Save correct usage pattern
  - name: save_correct_pattern
    type: tool_call
    tool: save_api_pattern
    description: Save the correct API usage
    approval_required: false
    condition: ${investigation.data_correct == true}
    parameters:
      name: "Correct Usage - ${incident.service_name} ${incident.path}"
      service: ${incident.service_name}
      apiType: rest
      pattern: ${investigation.corrected_parameters}
      tags:
        - correct_usage
        - ${incident.service_name}
        - verified
```

---

## Custom Workflow Development

### Creating a New Workflow

1. **Define the workflow structure** in YAML
2. **Identify key decision points** (reasoning steps)
3. **Determine tool calls needed** (MCP tools)
4. **Add approval steps** for high-risk actions
5. **Implement pattern learning** (save successful resolutions)

### Example: Custom Deployment Failure Workflow

```yaml
name: Deployment Failure Investigation
description: Diagnose failed deployments
version: 1.0.0

steps:
  - name: classify_deployment_failure
    type: reasoning
    llm_prompt: |
      Classify deployment failure:
      - build_failure: Build process failed
      - test_failure: Tests failed during deployment
      - rollout_failure: Deployment to production failed
      - health_check_failure: New version failed health checks

  - name: check_build_logs
    type: tool_call
    tool: call_rest_api
    parameters:
      service: ci_cd_system
      method: GET
      path: /builds/${deployment_id}/logs

  - name: analyze_logs
    type: reasoning
    llm_prompt: |
      Analyze build logs and identify root cause.

  - name: suggest_fix
    type: reasoning
    llm_prompt: |
      Based on the failure, suggest:
      - Rollback to previous version
      - Fix configuration
      - Fix code issue

  - name: await_approval
    type: approval

  - name: execute_fix
    type: tool_call
    tool: call_rest_api
    approval_required: true
    parameters: ${actions.approved[0].parameters}

  - name: verify_deployment
    type: tool_call
    tool: call_rest_api
    parameters:
      service: ${incident.service_name}
      method: GET
      path: /health

  - name: save_deployment_pattern
    type: tool_call
    tool: save_api_pattern
    condition: ${deployment.successful == true}
```

### Best Practices

1. **Start with classification**: Always classify the incident first
2. **Use pattern search**: Search for similar incidents early
3. **Multiple diagnostic steps**: Don't jump to conclusions
4. **Risk assessment**: Evaluate risk before suggesting actions
5. **Verification**: Always verify resolution after executing actions
6. **Save patterns**: Save successful resolutions for future learning

---

## Workflow Testing

### Integration Test Template

```typescript
import { describe, it, expect } from 'vitest';
import { AgentOrchestrator } from '../src/agent/orchestrator';
import { WorkflowEngine } from '../src/workflows/engine';

describe('Service Down Workflow', () => {
  it('should diagnose service down incident', async () => {
    const engine = new WorkflowEngine();
    const workflow = await engine.loadFromYAML(
      './workflows/service-down.yaml'
    );

    const orchestrator = new AgentOrchestrator(llmClient, mcpClient, {});
    await orchestrator.loadWorkflow('service-down', workflow);

    const result = await orchestrator.executeWorkflow('service-down', {
      messages: [
        {
          role: 'user',
          content: 'API server at api.example.com is not responding'
        }
      ]
    });

    expect(result.success).toBe(true);
    expect(result.finalState.incident.type).toBe('service_down');
    expect(result.finalState.actions.suggested.length).toBeGreaterThan(0);
  });
});
```

---

## Conclusion

These workflows provide a **systematic approach** to IT/DevOps incident response, combining:

- **Structured investigation** following proven diagnostic patterns
- **LLM-powered reasoning** for context-aware analysis
- **MCP tool integration** for API interactions
- **Pattern learning** to improve over time
- **Human oversight** for safety and trust

New workflows can be easily added by following the YAML schema and best practices outlined in this document.

---

**Next Steps**: See [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) for instructions on running and testing these workflows locally.

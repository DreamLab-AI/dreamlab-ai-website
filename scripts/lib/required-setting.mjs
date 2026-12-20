// Required host settings for operator jobs and provisioning scripts.
//
// These scripts used to fall back silently to paths inside the Agentbox
// container (/home/devuser/workspace/agentbox/.env, .agentbox/<job>/, the
// sidestr key directory). Agentbox has been retired as the agent runtime in
// favour of Stratum, and where each job runs after that move is undecided
// (docs/deployment/README.md, "Operator-host jobs"). A silent default would
// keep a job pointed at a host that may no longer be the right one, so each
// path is a required setting: the place that schedules or runs the job names
// it, and a run without it stops before doing anything, with exit code 2.

export const SETTINGS_DOC = 'docs/deployment/README.md, "Operator-host jobs"';

/** Thrown when a required setting is unset or blank. */
export class MissingSettingError extends Error {
  constructor(name, purpose) {
    super(
      `${name} is not set (${purpose}). This job has no default host since the Agentbox ` +
        `retirement; set it where the job is scheduled or run (${SETTINGS_DOC}).`,
    );
    this.name = "MissingSettingError";
    this.setting = name;
  }
}

/**
 * The value of `name` in `env`, or a MissingSettingError when it is unset or
 * blank. `purpose` says what the setting is for, in a few words.
 */
export function requiredSetting(name, purpose, env = process.env) {
  const value = env[name];
  if (typeof value === "string" && value.trim() !== "") return value;
  throw new MissingSettingError(name, purpose);
}

/**
 * requiredSetting for a command-line script: on a missing setting, print the
 * reason prefixed with `tool` and exit with code 2 before any work is done.
 */
export function requiredSettingOrExit(tool, name, purpose, env = process.env) {
  try {
    return requiredSetting(name, purpose, env);
  } catch (e) {
    if (!(e instanceof MissingSettingError)) throw e;
    console.error(`[${tool}] ERROR: ${e.message}`);
    process.exit(2);
  }
}

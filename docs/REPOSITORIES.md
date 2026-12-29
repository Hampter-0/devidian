# GitHub and GitLab

Connect a repository to a project and its branches, pull requests, commits and checks show up under **Code**. A branch or pull request that names a task, such as `dev-42-login`, also shows up on that task. Everyone in the project sees this, also without an account on GitHub or GitLab. Guests outside the project who can open a public or shared task don't.

## GitHub

An owner or admin connects GitHub once, under **Settings > Integrations**. GitHub makes an app that belongs to your own account or organisation, and asks which repositories it can see. Nothing goes through a server of someone else.

After that, owners and admins connect a repository in the settings of a project. Members can't, because the app may see private repositories that aren't meant for them.

The app itself only reads. It can also write to code and pull requests, so that people can do that with [their own account](#reviewing-merging-and-creating-branches).

## GitLab

Any member of a project can connect a repository on gitlab.com or your own GitLab, with a [project access token](https://docs.gitlab.com/user/project/settings/project_access_tokens/):

- the role Developer and the scope `read_api` are enough to show everything;
- with the role Maintainer and the scope `api`, Devidian adds a webhook so changes show up right away.

A GitLab inside your own network has to be named in `ALLOWED_PRIVATE_HOSTS`, as the server doesn't send to private addresses otherwise.

## Reviewing, merging and creating branches

Open a pull request under **Code** to read its description, comments, checks and changes, review it line by line and merge it. **Create branch** on a task makes a branch named after it.

Everyone does this with their own account, so GitHub or GitLab decides what each person may see and do, and shows their name with it. Without an account you only see the title and state of a pull request.

- **GitHub:** the button takes you to GitHub to say yes, and back. The app has to be installed on the repository.
- **GitLab:** make a [personal access token](https://docs.gitlab.com/user/profile/personal_access_tokens/) with the scope `api`. It is sent to the GitLab of that repository only.

Comments on lines stay on your device until you send the review. GitLab has no way to ask for changes from outside; leave a comment there instead. You can disconnect your accounts under **Settings > Account**.

## Moving tasks along

**Move tasks along**, in the menu of a repository, picks the section a task goes to when there is a branch for it, when a pull request opens and when it is merged. A task is completed when its last open pull request is merged.

- Draft pull requests count as opened once they are ready for review.
- Pull requests from forks don't move tasks, as anyone can open one.
- What was there before you connected the repository doesn't move anything.

## How fast changes show up

GitHub and GitLab tell Devidian about changes when `APP_URL` starts with `https://` and they can reach it. Otherwise Devidian looks every two minutes.

## Secrets

Tokens and the key of the app are encrypted in the database with a key made from `AUTH_SECRET`. When you change `AUTH_SECRET`, or put a backup back on a server with another one, connect GitHub and GitLab again.

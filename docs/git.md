# Git：用工作区、暂存区和提交图解释常见操作

## 我改了什么，哪些东西会被提交？

`git status --short` 看文件状态；`git diff` 比较工作区与暂存区，`git diff --cached` 比较暂存区与 HEAD。`git add -p` 可以逐块暂存。想撤回一次 add 且保留编辑，用 `git restore --staged -- 文件`。Git 记录快照，重命名通常是在比较时根据内容相似度推断；重命名并大改后可能显示为删除加新增。[git restore](https://git-scm.com/docs/git-restore)

## reset、revert、恢复旧文件和 amend 怎么选？

| 目标 | 操作和结果 |
| --- | --- |
| 让一次已发布的普通提交失效 | `git revert 提交` 生成一条逆向提交，保留共享历史。 |
| 重新组织本地最后一次提交 | `git reset --soft HEAD~1` 移动分支，改动仍在暂存区；默认 mixed 还重置暂存区，工作区内容保留。hard 也会覆盖已跟踪文件的工作区修改。 |
| 恢复曾经删除的一个文件 | `git log --all -- 路径` 找到仍含该文件的提交，再 `git restore --source=提交 -- 路径`，检查后暂存并提交。 |
| 修改最后一次本地提交说明 | `git commit --amend` 替换该提交，提交 ID 会变，已暂存内容也会进入新提交。 |

切换任务可用 `git stash push -u -m "说明"`，`-u` 包含未跟踪文件。`stash apply` 应用后保留条目，`stash pop` 成功时移除条目。用 `git reflog` 可查本地引用最近指向过哪些提交。[git reset](https://git-scm.com/docs/git-reset) · [git stash](https://git-scm.com/docs/git-stash)

## 为什么 cherry-pick 只是新增一行也会冲突？

设源提交 P→C 把 `const total = price` 改为 `const total = price + fee`，目标分支已把同一行改成 `const total = subtotal`。Git 需要把 P 到 C 的变化应用到当前内容；上下文和语义都可能不同，哪怕新变量名从没出现过。用 `git show 提交` 看来源变化，用 `git status` 找冲突文件，核对 base、current、incoming 后编辑最终结果，`git add` 再 `git cherry-pick --continue`；要撤销此次进行中的操作用 `--abort`。

默认 cherry-pick 通常产生一个新提交。`-n` 只把变化应用到暂存区和工作区，可合并几次选取再统一提交。选择合并提交时 `-m 1` 表示以它的第一个父提交为基准计算差异；父编号由提交图决定，没有固定分支名。同理，revert 一个 merge 也需要明确主线父节点。[git cherry-pick](https://git-scm.com/docs/git-cherry-pick)

## 远程删了分支，为什么本地还能切换？

`main`、`origin/main` 和远程服务器上的 main 是不同的引用。`git fetch --prune` 更新远程跟踪引用并清理远端已不存在的相应引用，本地开发分支仍保留。`git branch --show-current` 查当前分支；`git switch -c 新分支` 从当前提交建分支；`git switch --track origin/分支` 可基于远程跟踪引用建本地分支。合并完成后用 `git branch -d 分支` 删除本地分支；删除远端分支是单独的 `git push origin --delete 分支`。[git fetch](https://git-scm.com/docs/git-fetch) · [git branch](https://git-scm.com/docs/git-branch)

## PR 图上的岔路、merge base 和 detached HEAD 怎么读？

线表示父子关系，分支名是指向提交的可移动引用。共同祖先是两条历史分开前共享的基础；`git diff main...feature` 看从 merge base 到 feature 的变化。合并提交一般能看到多个父节点。`git switch --detach 提交` 适合临时查看旧状态，要保留由此继续的工作可在离开前创建分支。解决冲突时，编辑器里的“同时接受”只会合并文本，还需检查 JSX、导入顺序和测试结果。[Git 分支与合并](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging)

## Worktree 怎样让热修与功能开发并行？

`git worktree add -b fix/header ../header-fix main` 会创建另一个目录与分支。二者共享对象库和大多数引用，各有工作区、HEAD 和暂存区。通常同一分支只在一处检出。分别安装各自锁文件需要的依赖并使用不同服务端口；共享 node_modules 可能在两条分支依赖不同时造成不可复现的构建。用 `git worktree list` 核实路径，确认工作已保存后通过 `git worktree remove 路径` 收尾。[git worktree](https://git-scm.com/docs/git-worktree)

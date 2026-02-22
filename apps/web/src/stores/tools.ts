import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiGet } from '../composables/useApi';

interface ToolStat {
  name: string;
  invocationCount: number;
  errorCount: number;
  errorRate: number;
  avgTokens: number;
}

interface SkillStat {
  name: string;
  invocationCount: number;
  sessionCount: number;
}

export const useToolsStore = defineStore('tools', () => {
  const tools = ref<ToolStat[]>([]);
  const skills = ref<SkillStat[]>([]);
  const subagents = ref<SkillStat[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetch(days?: number) {
    loading.value = true;
    error.value = null;
    try {
      const qs = days ? `?days=${days}` : '';
      const [toolsRes, skillsRes] = await Promise.all([
        apiGet<{ tools: ToolStat[] }>(`/api/stats/tools${qs}`),
        apiGet<{ skills: SkillStat[]; subagents: SkillStat[] }>(`/api/stats/skills${qs}`),
      ]);
      tools.value = toolsRes.tools;
      skills.value = skillsRes.skills;
      subagents.value = skillsRes.subagents;
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  return { tools, skills, subagents, loading, error, fetch };
});
